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

export const myProgramsSchema = {
  response: {
    200: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "name", "group", "image", "individual"],
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
          group: { type: "string" },
          image: { type: ["string", "null"] },
          individual: { type: "boolean" },
        },
      },
    },
  },
} as const;

export const exercisesSchema = {
  response: {
    200: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "name", "muscles", "difficulty", "equipment", "image", "weighted"],
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
          muscles: { type: "array", items: { type: "string" } },
          difficulty: { type: "string" },
          equipment: { type: "array", items: { type: "string" } },
          image: { type: ["string", "null"] },
          weighted: { type: "boolean" },
        },
      },
    },
  },
} as const;

export const individualProgramSchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["name", "group", "workouts"],
    properties: {
      name: { type: "string", minLength: 1 },
      group: {
        type: "string",
        enum: ["Груди", "Руки", "Ноги", "Прес", "Спина", "Фул баді"],
      },
      workouts: {
        type: "array",
        minItems: 1,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["day", "type", "weekday", "exercises"],
          properties: {
            day: { type: "integer", minimum: 1 },
            weekday: { type: "integer", minimum: 1, maximum: 7 },
            type: { type: "string", enum: ["strength", "cardio", "yoga"] },
            exercises: {
              type: "array",
              minItems: 1,
              items: {
                type: "object",
                additionalProperties: false,
                required: ["exerciseId", "repetitions", "duration", "load"],
                properties: {
                  exerciseId: { type: "integer", minimum: 1 },
                  repetitions: { type: ["integer", "null"], minimum: 1 },
                  duration: { type: ["integer", "null"], minimum: 1 },
                  load: { type: ["number", "null"], exclusiveMinimum: 0 },
                },
              },
            },
          },
        },
      },
    },
  },
  response: {
    201: {
      type: "object",
      additionalProperties: false,
      required: ["id"],
      properties: {
        id: { type: "integer" },
      },
    },
  },
} as const;

export type IndividualProgramBody = {
  name: string;
  group: "Груди" | "Руки" | "Ноги" | "Прес" | "Спина" | "Фул баді";
  workouts: {
    day: number;
    weekday: number;
    type: "strength" | "cardio" | "yoga";
    exercises: {
      exerciseId: number;
      repetitions: number | null;
      duration: number | null;
      load: number | null;
    }[];
  }[];
};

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

export const selectProgramSchema = {
  params: programParamsSchema.params,
  body: {
    type: "object",
    additionalProperties: false,
    required: ["weekdays"],
    properties: {
      weekdays: {
        type: "array",
        minItems: 1,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["day", "weekday"],
          properties: {
            day: { type: "integer", minimum: 1 },
            weekday: { type: "integer", minimum: 1, maximum: 7 },
          },
        },
      },
    },
  },
} as const;

export type SelectProgramBody = {
  weekdays: { day: number; weekday: number }[];
};
