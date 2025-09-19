import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { createUser } from '../handlers/create_user';
import { eq } from 'drizzle-orm';

// Simple test input
const testInput: CreateUserInput = {
  username: 'testuser',
  email: 'test@example.com'
};

describe('createUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a user', async () => {
    const result = await createUser(testInput);

    // Basic field validation
    expect(result.username).toEqual('testuser');
    expect(result.email).toEqual('test@example.com');
    expect(result.id).toBeDefined();
    expect(typeof result.id).toBe('number');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save user to database', async () => {
    const result = await createUser(testInput);

    // Query using proper drizzle syntax
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].username).toEqual('testuser');
    expect(users[0].email).toEqual('test@example.com');
    expect(users[0].created_at).toBeInstanceOf(Date);
    expect(users[0].updated_at).toBeInstanceOf(Date);
  });

  it('should create user with different valid inputs', async () => {
    const alternativeInput: CreateUserInput = {
      username: 'pokemon_master123',
      email: 'pokemonmaster@pokecenter.com'
    };

    const result = await createUser(alternativeInput);

    expect(result.username).toEqual('pokemon_master123');
    expect(result.email).toEqual('pokemonmaster@pokecenter.com');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should fail when creating duplicate username', async () => {
    // Create first user
    await createUser(testInput);

    // Attempt to create another user with same username
    const duplicateUsernameInput: CreateUserInput = {
      username: 'testuser', // Same username
      email: 'different@example.com'
    };

    await expect(createUser(duplicateUsernameInput)).rejects.toThrow(/duplicate/i);
  });

  it('should fail when creating duplicate email', async () => {
    // Create first user
    await createUser(testInput);

    // Attempt to create another user with same email
    const duplicateEmailInput: CreateUserInput = {
      username: 'differentuser',
      email: 'test@example.com' // Same email
    };

    await expect(createUser(duplicateEmailInput)).rejects.toThrow(/duplicate/i);
  });

  it('should create multiple users with unique data', async () => {
    const user1Input: CreateUserInput = {
      username: 'trainer1',
      email: 'trainer1@pokemon.com'
    };

    const user2Input: CreateUserInput = {
      username: 'trainer2',
      email: 'trainer2@pokemon.com'
    };

    const user1 = await createUser(user1Input);
    const user2 = await createUser(user2Input);

    // Verify both users were created with different IDs
    expect(user1.id).not.toEqual(user2.id);
    expect(user1.username).toEqual('trainer1');
    expect(user2.username).toEqual('trainer2');
    expect(user1.email).toEqual('trainer1@pokemon.com');
    expect(user2.email).toEqual('trainer2@pokemon.com');

    // Verify both exist in database
    const allUsers = await db.select().from(usersTable).execute();
    expect(allUsers).toHaveLength(2);
  });
});