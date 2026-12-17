const personView = {
  type: "object",
  additionalProperties: false,
  required: ["id", "name"],
  properties: {
    id: { type: "integer" },
    name: { type: "string" },
  },
} as const;

export const friendUsersSchema = {
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      q: { type: "string" },
    },
  },
  response: {
    200: {
      type: "array",
      items: personView,
    },
  },
} as const;

export const friendsSchema = {
  response: {
    200: {
      type: "array",
      items: personView,
    },
  },
} as const;

export const addFriendSchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["userId"],
    properties: {
      userId: { type: "integer", minimum: 1 },
    },
  },
  response: {
    201: personView,
  },
} as const;

export const removeFriendSchema = {
  params: {
    type: "object",
    additionalProperties: false,
    required: ["userId"],
    properties: {
      userId: { type: "integer" },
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

export const friendsRatingSchema = {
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
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "name", "rating", "me"],
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
          rating: { type: "integer", minimum: 0 },
          me: { type: "boolean" },
        },
      },
    },
  },
} as const;

export type AddFriendBody = {
  userId: number;
};

export type FriendParams = {
  userId: number;
};

export type FriendsQuery = {
  q?: string;
};

export type FriendsRatingQuery = {
  from: string;
  to: string;
};
