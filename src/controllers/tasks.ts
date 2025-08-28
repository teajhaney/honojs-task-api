import type { Context } from 'hono';
import { Database } from 'bun:sqlite';
import { Task } from '../types';

export async function createTask(c: Context, db: Database) {
  const userId = c.get('jwtPayload').userId;
  const userRole = c.get('jwtPayload').role;
  const { title, description } = await c.req.json();

  if (!userId) {
    return c.json(
      {
        message: 'Unauthenticated!! only authenticated user can create a task',
      },
      403
    );
  }
  if (userRole !== 'admin') {
    return c.json(
      { message: 'Unauthorized!! only admin user can create a task' },
      403
    );
  }

  try {
    const result = (await db
      .query(
        `
			INSERT INTO tasks (user_id, title, description)
			VALUES (?, ?, ?) RETURNING *
		`
      )
      .get(userId, title, description)) as Task;

    return c.json(result, 201);
  } catch (error) {
    console.log(error);
    return c.json({ error: 'Internal server error' }, 500);
  }
}
