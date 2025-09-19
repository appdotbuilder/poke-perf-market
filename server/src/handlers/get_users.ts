import { db } from '../db';
import { usersTable } from '../db/schema';
import { type User } from '../schema';

export const getUsers = async (): Promise<User[]> => {
  try {
    const results = await db.select()
      .from(usersTable)
      .execute();

    // Return the users - no numeric conversions needed as all fields are text/timestamp/serial
    return results;
  } catch (error) {
    console.error('Get users failed:', error);
    throw error;
  }
};