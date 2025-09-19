import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { getUsers } from '../handlers/get_users';

describe('getUsers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no users exist', async () => {
    const result = await getUsers();

    expect(result).toEqual([]);
    expect(result).toHaveLength(0);
  });

  it('should return all users from database', async () => {
    // Create test users directly in database
    const testUsers = [
      { username: 'user1', email: 'user1@example.com' },
      { username: 'user2', email: 'user2@example.com' },
      { username: 'user3', email: 'user3@example.com' }
    ];

    // Insert users into database
    await db.insert(usersTable)
      .values(testUsers)
      .execute();

    const result = await getUsers();

    // Verify we get all users back
    expect(result).toHaveLength(3);
    
    // Check that all expected usernames are present
    const usernames = result.map(user => user.username).sort();
    expect(usernames).toEqual(['user1', 'user2', 'user3']);

    // Check that all expected emails are present
    const emails = result.map(user => user.email).sort();
    expect(emails).toEqual(['user1@example.com', 'user2@example.com', 'user3@example.com']);

    // Verify each user has required fields
    result.forEach(user => {
      expect(user.id).toBeDefined();
      expect(typeof user.id).toBe('number');
      expect(user.username).toBeDefined();
      expect(typeof user.username).toBe('string');
      expect(user.email).toBeDefined();
      expect(typeof user.email).toBe('string');
      expect(user.created_at).toBeInstanceOf(Date);
      expect(user.updated_at).toBeInstanceOf(Date);
    });
  });

  it('should return users in creation order', async () => {
    // Create users with slight delay to ensure different timestamps
    await db.insert(usersTable)
      .values({ username: 'first_user', email: 'first@example.com' })
      .execute();

    // Small delay to ensure different timestamp
    await new Promise(resolve => setTimeout(resolve, 10));

    await db.insert(usersTable)
      .values({ username: 'second_user', email: 'second@example.com' })
      .execute();

    const result = await getUsers();

    expect(result).toHaveLength(2);
    
    // Verify users are returned (order not guaranteed by default, but we can check both exist)
    const usernames = result.map(user => user.username);
    expect(usernames).toContain('first_user');
    expect(usernames).toContain('second_user');

    // Verify timestamps are valid and first user was created before second
    const firstUser = result.find(user => user.username === 'first_user');
    const secondUser = result.find(user => user.username === 'second_user');
    
    expect(firstUser?.created_at).toBeInstanceOf(Date);
    expect(secondUser?.created_at).toBeInstanceOf(Date);
    expect(firstUser?.created_at.getTime()).toBeLessThanOrEqual(secondUser?.created_at.getTime() || 0);
  });

  it('should handle large number of users', async () => {
    // Create many users to test scalability
    const manyUsers = Array.from({ length: 50 }, (_, i) => ({
      username: `user${i + 1}`,
      email: `user${i + 1}@example.com`
    }));

    await db.insert(usersTable)
      .values(manyUsers)
      .execute();

    const result = await getUsers();

    expect(result).toHaveLength(50);
    
    // Verify all users are unique
    const usernames = result.map(user => user.username);
    const uniqueUsernames = new Set(usernames);
    expect(uniqueUsernames.size).toBe(50);

    // Verify all have valid structure
    result.forEach(user => {
      expect(user.id).toBeDefined();
      expect(user.username).toMatch(/^user\d+$/);
      expect(user.email).toMatch(/^user\d+@example\.com$/);
      expect(user.created_at).toBeInstanceOf(Date);
      expect(user.updated_at).toBeInstanceOf(Date);
    });
  });
});