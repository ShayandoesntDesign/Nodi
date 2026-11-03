import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const workspaceSchema = z.object({
  name: z.string().trim().min(2).max(120),
});

function makeSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "workspace";
}

async function createUniqueSlug(base: string): Promise<string> {
  let candidate = makeSlug(base);
  let suffix = 1;

  while (await prisma.workspace.findUnique({ where: { slug: candidate } })) {
    candidate = `${makeSlug(base)}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: "You must be signed in to create a workspace." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = workspaceSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Workspace name must be at least 2 characters long." }, { status: 400 });
    }

    const slug = await createUniqueSlug(parsed.data.name);
    const workspace = await prisma.workspace.create({
      data: {
        name: parsed.data.name,
        slug,
        ownerId: user.id,
        members: {
          create: {
            userId: user.id,
            role: "OWNER",
            active: true,
          },
        },
      },
      include: {
        owner: true,
      },
    });

    return NextResponse.json({
      ok: true,
      workspace: {
        id: workspace.id,
        name: workspace.name,
        slug: workspace.slug,
      },
    });
  } catch (error) {
    console.error("workspace creation failed", error);
    return NextResponse.json({ error: "Unable to create this workspace right now." }, { status: 500 });
  }
}
