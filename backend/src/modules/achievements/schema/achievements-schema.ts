const achievementView = {
  type: "object",
  additionalProperties: false,
  required: ["id", "name", "rule"],
  properties: {
    id: { type: "integer" },
    name: { type: "string" },
    rule: { type: "integer", minimum: 1 },
  },
} as const;

const achievementBody = {
  type: "object",
  additionalProperties: false,
  required: ["name", "rule"],
  properties: {
    name: { type: "string", minLength: 1 },
    rule: { type: "integer", minimum: 1 },
  },
} as const;

export const achievementsSchema = {
  response: {
    200: {
      type: "array",
      items: achievementView,
    },
  },
} as const;

export const myAchievementsSchema = {
  response: {
    200: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "name", "rule", "awarded", "progress"],
        properties: {
          ...achievementView.properties,
          awarded: { type: ["string", "null"] },
          progress: { type: "integer", minimum: 0 },
        },
      },
    },
  },
} as const;

export const createAchievementSchema = {
  body: achievementBody,
  response: {
    201: achievementView,
  },
} as const;

export const updateAchievementSchema = {
  params: {
    type: "object",
    additionalProperties: false,
    required: ["id"],
    properties: {
      id: { type: "integer" },
    },
  },
  body: achievementBody,
  response: {
    200: achievementView,
  },
} as const;

export const deleteAchievementSchema = {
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

export type AchievementBody = {
  name: string;
  rule: number;
};

export type AchievementParams = {
  id: number;
};
