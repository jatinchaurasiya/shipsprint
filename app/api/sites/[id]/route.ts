import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import {
  MAX_CONTENT_BYTES,
  firstIssue,
  isValidUuid,
  updateSiteSchema,
  type ValidatedSiteContent,
} from "@/lib/validation";
import {
  collectSiteAssetUrls,
  deleteFromR2,
  extractOwnedR2Key,
} from "@/lib/storage/r2";
import type { SiteStatus } from "@/types/database";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid site ID." }, { status: 400 });
  }
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: site, error } = await supabase
      .from("sites")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error || !site) {
      return NextResponse.json(
        { error: "Landing page not found or access denied." },
        { status: 404 }
      );
    }

    return NextResponse.json({ site });
  } catch (error) {
    logger.exception("site fetch failed", error, { site_id: id });
    return NextResponse.json(
      { error: "Failed to load landing page." },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid site ID." }, { status: 400 });
  }
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify site belongs to user
    const { data: existingSite, error: fetchError } = await supabase
      .from("sites")
      .select("id, user_id")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existingSite) {
      return NextResponse.json(
        { error: "Landing page not found or access denied." },
        { status: 404 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 }
      );
    }

    const parsed = updateSiteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
    }

    const { content, status, theme } = parsed.data;
    const updatePayload: {
      updated_at: string;
      content?: ValidatedSiteContent;
      status?: SiteStatus;
      published_at?: string | null;
      theme?: string;
    } = {
      updated_at: new Date().toISOString(),
    };

    if (content) {
      // Size cap enforced before the write, not after.
      const bytes = Buffer.byteLength(JSON.stringify(content), "utf8");
      if (bytes > MAX_CONTENT_BYTES) {
        return NextResponse.json(
          {
            error: `Page content is too large (${Math.round(bytes / 1024)}KB, limit ${Math.round(MAX_CONTENT_BYTES / 1024)}KB).`,
          },
          { status: 413 }
        );
      }
      updatePayload.content = content;
    }

    if (status) {
      updatePayload.status = status;
      updatePayload.published_at =
        status === "published" ? new Date().toISOString() : null;
    }

    if (theme !== undefined) {
      updatePayload.theme = theme;
    }

    const { data: updatedSite, error: updateError } = await supabase
      .from("sites")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (updateError) {
      logger.error("site update failed", { site_id: id, detail: updateError.message });
      return NextResponse.json(
        { error: "Failed to update landing page." },
        { status: 500 }
      );
    }

    return NextResponse.json({ site: updatedSite });
  } catch (error) {
    logger.exception("site update failed", error, { site_id: id });
    return NextResponse.json(
      { error: "Failed to update landing page." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid site ID." }, { status: 400 });
  }
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify site belongs to user
    const { data: existingSite, error: fetchError } = await supabase
      .from("sites")
      .select("id, user_id, content")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existingSite) {
      return NextResponse.json(
        { error: "Landing page not found or access denied." },
        { status: 404 }
      );
    }

    const content = existingSite.content as ValidatedSiteContent | null;
    const urlsToDelete = collectSiteAssetUrls(content);

    const { error: deleteError } = await supabase
      .from("sites")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (deleteError) {
      logger.error("site delete failed", { site_id: id, detail: deleteError.message });
      return NextResponse.json(
        { error: "Failed to delete landing page." },
        { status: 500 }
      );
    }

    if (urlsToDelete.length > 0) {
      // Avoid deleting an asset if another site owned by the same user still references it.
      const { data: remainingSites } = await supabase
        .from("sites")
        .select("content")
        .eq("user_id", user.id);

      const stillReferencedKeys = new Set<string>();
      for (const row of remainingSites ?? []) {
        const remainingUrls = collectSiteAssetUrls(
          row.content as ValidatedSiteContent | null
        );
        for (const u of remainingUrls) {
          const key = extractOwnedR2Key(u, user.id);
          if (key) stillReferencedKeys.add(key);
        }
      }

      const orphanUrls = urlsToDelete.filter((u) => {
        const key = extractOwnedR2Key(u, user.id);
        return key !== null && !stillReferencedKeys.has(key);
      });

      if (orphanUrls.length > 0) {
        deleteFromR2(orphanUrls, user.id).catch((err) =>
          logger.warn("failed to clean up deleted site assets from R2", {
            error: err instanceof Error ? err.message : String(err),
            site_id: id,
          })
        );
      }
    }

    return NextResponse.json({ success: true, id });
  } catch (error) {
    logger.exception("site delete failed", error, { site_id: id });
    return NextResponse.json(
      { error: "Failed to delete landing page." },
      { status: 500 }
    );
  }
}
