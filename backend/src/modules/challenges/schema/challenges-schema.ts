const challengeView = {
  type: "object",
  additionalProperties: false,
  required: ["id", "name", "goal", "start", "end"],
  properties: {
    id: { type: "integer" },
    name: { type: "string" },
    goal: { type: "integer", minimum: 1 },
    start: { type: "string" },
    end: { type: "string" },
  },
} as const;

const challengeBody = {
  type: "object",
  additionalProperties: false,
  required: ["name", "goal", "start", "end"],
  properties: {
    name: { type: "string", minLength: 1 },
    goal: { type: "integer", minimum: 1 },
    start: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    end: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
  },
} as const;

export const challengesSchema = {
  response: {
    200: {
      type: "array",
      items: challengeView,
    },
  },
} as const;

export const myChallengesSchema = {
  response: {
    200: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "name", "goal", "start", "end", "progress"],
        properties: {
          ...challengeView.properties,
          progress: { type: "integer", minimum: 0 },
        },
      },
    },
  },
} as const;

export const createChallengeSchema = {
  body: challengeBody,
  response: {
    201: challengeView,
  },
} as const;

export const updateChallengeSchema = {
  params: {
    type: "object",
    additionalProperties: false,
    required: ["id"],
    properties: {
      id: { type: "integer" },
    },
  },
  body: challengeBody,
  response: {
    200: challengeView,
  },
} as const;

export const deleteChallengeSchema = {
  params: {
    type: "object",
    additionalProperties: false,
    required: ["id"],
    properties: {
      id: { type: "integer" },
    },
  },
  response: {
    200: {
      type: "object",
      additionalProperties: false,
      required: ["id"],
      properties: {
        id: { type: "integer" },
      },
    },
  },
} as const;

export type ChallengeBody = {
  name: string;
  goal: number;
  start: string;
  end: string;
};

export type ChallengeParams = {
  id: number;
};
