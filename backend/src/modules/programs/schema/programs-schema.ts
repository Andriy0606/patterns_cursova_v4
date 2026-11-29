export const libraryProgramsSchema = {
  response: {
    200: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "name", "group", "image"],
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
          group: { type: "string" },
          image: { type: ["string", "null"] },
        },
      },
    },
  },
} as const;

export const programParamsSchema = {
  params: {
    type: "object",
    additionalProperties: false,
    required: ["id"],
    properties: {
      id: { type: "integer" },
    },
  },
} as const;
