import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createSubmissionSchema, normalizeRepoUrl, reviewSchema } from "@ph/shared";

describe("normalizeRepoUrl", () => {
  it("treats casing, trailing slash, .git and www as the same repo", () => {
    const variants = [
      "https://github.com/Dev/ph-project",
      "https://github.com/dev/ph-project/",
      "https://github.com/dev/ph-project.git",
      "http://www.github.com/dev/ph-project",
    ];
    const set = new Set(variants.map(normalizeRepoUrl));
    assert.equal(set.size, 1);
  });
});

describe("createSubmissionSchema", () => {
  const valid = {
    projectName: "Monster House",
    repoUrl: "https://github.com/me/monster-house",
    liveUrl: "",
    description: "A responsive landing page built with Tailwind.",
  };

  it("accepts a valid payload and drops an empty live link", () => {
    const r = createSubmissionSchema.safeParse(valid);
    assert.ok(r.success);
    assert.equal(r.data.liveUrl, undefined);
  });

  it("keeps the live link exactly as entered", () => {
    const live = "https://Example.com/Case/Sensitive";
    const r = createSubmissionSchema.safeParse({ ...valid, liveUrl: live });
    assert.ok(r.success);
    assert.equal(r.data.liveUrl, live);
  });

  it("rejects non-http(s) URLs and short descriptions", () => {
    assert.ok(!createSubmissionSchema.safeParse({ ...valid, repoUrl: "javascript:alert(1)" }).success);
    assert.ok(!createSubmissionSchema.safeParse({ ...valid, description: "too short" }).success);
  });
});

describe("reviewSchema", () => {
  it("never allows PENDING as a review decision", () => {
    assert.ok(!reviewSchema.safeParse({ status: "PENDING" }).success);
    assert.ok(reviewSchema.safeParse({ status: "APPROVED", note: "nice" }).success);
  });
});
