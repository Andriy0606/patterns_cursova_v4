export const createUploadSchema = {
  response: {
    201: {
      type: "object",
      additionalProperties: false,
      required: ["path"],
      properties: {
        path: { type: "string" },
      },
    },
  },
} as const;

export const readUploadSchema = {
  params: {
    type: "object",
    additionalProperties: false,
    required: ["name"],
    properties: {
      name: { type: "string", minLength: 1 },
    },
  },
} as const;
