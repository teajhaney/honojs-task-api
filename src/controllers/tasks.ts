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

export async function getTasks(c: Context, db: Database) {
  try {
    const allTasks = db.query('SELECT * FROM tasks').all() as Task[];
    return c.json(allTasks, 200);
  } catch (error) {
    console.log(error);
    return c.json({ error: 'Internal server error' }, 500);
  }
}

export async function getSingleTask(c: Context, db: Database) {
  try {
    const taskid = c.req.param('id');
    const task = db.query('SELECT * FROM tasks WHERE id = ?').get(taskid) as
      | Task
      | undefined;

    if (!task) {
      return c.json({ error: 'Task not found' }, 404);
    }
    return c.json(task, 200);
  } catch (error) {
    console.log(error);
    return c.json({ error: 'Internal server error' }, 500);
  }
}

export async function updateTask(c: Context, db: Database) {
  const userId = c.get('jwtPayload').userId;
  const userRole = c.get('jwtPayload').role;
  const taskId = c.req.param('id');
  const { title, description, user_id } = await c.req.json();

  if (!userId) {
    return c.json(
      {
        message:
          'Unauthenticated!! only authenticated user can update a task a task',
      },
      403
    );
  }
  if (userRole !== 'admin') {
    return c.json(
      { message: 'Unauthorized!! only admin user can update a task a task' },
      403
    );
  }
  try {
    const exsistingTask = db
      .query('SELECT * FROM tasks WHERE id = ?')
      .get(taskId) as Task | undefined;

    if (!exsistingTask) {
      return c.json({ error: 'Task not found' }, 404);
    }

    const updatedTask = db
      .query(
        `
		  UPDATE tasks 
		SET title = ?, description = ? 
		WHERE id = ? 
		RETURNING * `
      )
      .get(
        title || exsistingTask.title,
        description || exsistingTask.description,
        taskId
      ) as Task | undefined;

    return c.json(updatedTask, 200);
  } catch (error) {
    console.log(error);
    return c.json({ error: 'Internal server error' }, 500);
  }
}

export async function deleteTask(c: Context, db: Database) {
  const userId = c.get('jwtPayload').userId;
  const userRole = c.get('jwtPayload').role;
  if (!userId) {
    return c.json(
      {
        message: 'Unauthenticated!! only authenticated user can delete a task',
      },
      403
    );
  }
  if (userRole !== 'admin') {
    return c.json(
      { message: "Unauthorized!! you can't delete this task task" },
      403
    );
  }

  try {
    const taskid = c.req.param('id');
    const task = db
      .query('DELETE FROM tasks WHERE id = ? RETURNING *')
      .get(taskid) as Task | undefined;

    if (!task) {
      return c.json({ error: 'Task not found' }, 404);
    }
    return c.json({ message: 'Task deleted successfully', task }, 200);
  } catch (error) {
    console.log(error);
    return c.json({ error: 'Internal server error' }, 500);
  }
}
