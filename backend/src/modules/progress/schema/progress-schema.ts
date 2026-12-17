export const progressSchema = {
  querystring: {
    type: "object",
    additionalProperties: false,
    required: ["from", "to"],
    properties: {
      from: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
      to: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    },
  },
  response: {
    200: {
      type: "object",
      additionalProperties: false,
      required: ["weights", "calories", "sessions"],
      properties: {
        weights: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["date", "weight"],
            properties: {
              date: { type: "string" },
              weight: { type: "number" },
            },
          },
        },
        calories: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["date", "calories"],
            properties: {
              date: { type: "string" },
              calories: { type: "integer", minimum: 0 },
            },
          },
        },
        sessions: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["date", "count"],
            properties: {
              date: { type: "string" },
              count: { type: "integer", minimum: 1 },
            },
          },
        },
      },
    },
  },
} as const;

export type ProgressQuery = {
  from: string;
  to: string;
};
