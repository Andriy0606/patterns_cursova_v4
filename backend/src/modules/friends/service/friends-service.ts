import { calendarDate, calendarDay } from "../../../domain/TrainingSession.js";
import { User } from "../../../domain/User.js";
import {
  areFriends,
  countCompletedSessions,
  deleteFriendship,
  findClientById,
  insertFriendship,
  listClientUsers,
  listFriends,
  listRatingAccounts,
  type FriendUserRow,
} from "../repository/friends-repository.js";

export class FriendsRejected extends Error {}

export class FriendNotFound extends Error {}

export type RatingRow = {
  id: number;
  name: string;
  rating: number;
  me: boolean;
};

function dayFrom(iso: string, message: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    throw new FriendsRejected(message);
  }
  const date = calendarDate(iso);
  if (calendarDay(date) !== iso) {
    throw new FriendsRejected(message);
  }
  return date;
}

export async function getClientUsers(userId: number, query: string): Promise<FriendUserRow[]> {
  return listClientUsers(userId, query);
}

export async function getMyFriends(userId: number): Promise<FriendUserRow[]> {
  return listFriends(userId);
}

export async function addFriend(userId: number, friendId: number): Promise<FriendUserRow> {
  if (friendId === userId) {
    throw new FriendsRejected("Не можна додати себе");
  }
  const account = await findClientById(friendId);
  if (!account) {
    throw new FriendNotFound("Користувача не знайдено");
  }
  if (await areFriends(userId, friendId)) {
    throw new FriendsRejected("Уже в друзях");
  }
  await insertFriendship(userId, friendId);
  return { id: account.id, name: account.name };
}

export async function removeFriend(userId: number, friendId: number): Promise<void> {
  const removed = await deleteFriendship(userId, friendId);
  if (!removed) {
    throw new FriendNotFound("Друга не знайдено");
  }
}

export async function friendsRating(userId: number, fromIso: string, toIso: string): Promise<RatingRow[]> {
  const from = dayFrom(fromIso, "Вкажи початок");
  const to = dayFrom(toIso, "Вкажи кінець");
  if (to < from) {
    throw new FriendsRejected("Кінець періоду раніше за початок");
  }
  const fromDay = calendarDay(from);
  const toDay = calendarDay(to);

  const accounts = await listRatingAccounts(userId);
  const rows: RatingRow[] = [];
  for (const account of accounts) {
    const person = new User(account.id, account.name, account.email, account.password, account.role);
    const completed = await countCompletedSessions(account.id, fromDay, toDay);
    rows.push({
      id: person.id,
      name: person.name,
      rating: person.friendRating(from, to, completed),
      me: person.id === userId,
    });
  }
  rows.sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name, "uk") || a.id - b.id);
  return rows;
}
