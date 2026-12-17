const sessionLoadSchema = {
  type: "object",
  additionalProperties: false,
  required: ["exerciseId", "name", "repetitions", "load"],
  properties: {
    exerciseId: { type: "integer" },
    name: { type: "string" },
    repetitions: { type: "integer", minimum: 1 },
    load: { type: ["number", "null"] },
  },
} as const;

const sessionAwardSchema = {
  type: "object",
  additionalProperties: false,
  required: ["name"],
  properties: {
    name: { type: "string" },
  },
} as const;

const sessionChallengeSchema = {
  type: "object",
  additionalProperties: false,
  required: ["name", "progress", "goal"],
  properties: {
    name: { type: "string" },
    progress: { type: "integer", minimum: 0 },
    goal: { type: "integer", minimum: 1 },
  },
} as const;

const sessionViewSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "id",
    "date",
    "day",
    "programId",
    "programName",
    "state",
    "calories",
    "loads",
    "awards",
    "challenges",
    "bodyWeight",
  ],
  properties: {
    id: { type: "integer" },
    date: { type: "string" },
    day: { type: "integer" },
    programId: { type: "integer" },
    programName: { type: "string" },
    calories: { type: ["integer", "null"] },
    state: {
      type: "string",
      enum: ["planned", "missed", "inProgress", "completed"],
    },
    loads: {
      type: "array",
      items: sessionLoadSchema,
    },
    awards: {
      type: "array",
      items: sessionAwardSchema,
    },
    challenges: {
      type: "array",
      items: sessionChallengeSchema,
    },
    bodyWeight: { type: ["number", "null"] },
  },
} as const;

export const weighSessionSchema = {
  params: {
    type: "object",
    additionalProperties: false,
    required: ["id"],
    properties: {
      id: { type: "integer" },
    },
  },
  body: {
    type: "object",
    additionalProperties: false,
    required: ["weight"],
    properties: {
      weight: { type: "number", exclusiveMinimum: 0 },
    },
  },
  response: {
    200: sessionViewSchema,
  },
} as const;

export const userSessionsSchema = {
  response: {
    200: {
      type: "array",
      items: sessionViewSchema,
    },
  },
} as const;

export const finishSessionSchema = {
  params: {
    type: "object",
    additionalProperties: false,
    required: ["id"],
    properties: {
      id: { type: "integer" },
    },
  },
  response: {
    200: sessionViewSchema,
  },
} as const;

export const recordSessionSchema = {
  params: {
    type: "object",
    additionalProperties: false,
    required: ["id"],
    properties: {
      id: { type: "integer" },
    },
  },
  body: {
    type: "object",
    additionalProperties: false,
    required: ["exerciseId", "load"],
    properties: {
      exerciseId: { type: "integer", minimum: 1 },
      load: { type: "number", exclusiveMinimum: 0 },
    },
  },
  response: {
    200: sessionViewSchema,
  },
} as const;

export const startSessionSchema = {
  params: {
    type: "object",
    additionalProperties: false,
    required: ["id"],
    properties: {
      id: { type: "integer" },
    },
  },
  response: {
    200: sessionViewSchema,
  },
} as const;
