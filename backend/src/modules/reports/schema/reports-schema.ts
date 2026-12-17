export const reportsSchema = {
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
      required: ["workouts", "averageActivity", "completedSessions", "clients"],
      properties: {
        workouts: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["workoutId", "programName", "day", "count"],
            properties: {
              workoutId: { type: "integer", minimum: 1 },
              programName: { type: "string" },
              day: { type: "integer", minimum: 1 },
              count: { type: "integer", minimum: 1 },
            },
          },
        },
        averageActivity: { type: "number", minimum: 0 },
        completedSessions: { type: "integer", minimum: 0 },
        clients: { type: "integer", minimum: 0 },
      },
    },
  },
} as const;

export type ReportsQuery = {
  from: string;
  to: string;
};
