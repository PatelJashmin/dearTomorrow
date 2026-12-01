import { Types } from "mongoose";
import { describe, expect, it } from "vitest";

import { Reflection } from "./reflection.model.js";

describe("Reflection schema", () => {
  it("requires a letter reference and nonblank content", async () => {
    const reflection = new Reflection({ content: " \n  " });

    await expect(reflection.validate()).rejects.toMatchObject({
      errors: { letterId: expect.any(Error), content: expect.any(Error) },
    });
  });

  it("defines a unique index for the original letter", async () => {
    const reflection = new Reflection({
      letterId: new Types.ObjectId(),
      content: "I remember this differently now.",
    });

    await expect(reflection.validate()).resolves.toBeUndefined();
    expect(Reflection.schema.indexes()).toContainEqual([
      { letterId: 1 },
      expect.objectContaining({ unique: true }),
    ]);
  });
});
