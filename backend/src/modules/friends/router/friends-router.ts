import type { FastifyInstance } from "fastify";
import {
  createFriendship,
  destroyFriendship,
  listFriends,
  listRating,
  listUsers,
} from "../controller/friends-controller.js";
import {
  addFriendSchema,
  friendUsersSchema,
  friendsRatingSchema,
  friendsSchema,
  removeFriendSchema,
} from "../schema/friends-schema.js";

export function registerFriendRoutes(app: FastifyInstance): void {
  app.get("/api/friends/users", { schema: friendUsersSchema }, listUsers);
  app.get("/api/friends/rating", { schema: friendsRatingSchema }, listRating);
  app.get("/api/friends", { schema: friendsSchema }, listFriends);
  app.post("/api/friends", { schema: addFriendSchema }, createFriendship);
  app.delete("/api/friends/:userId", { schema: removeFriendSchema }, destroyFriendship);
}
