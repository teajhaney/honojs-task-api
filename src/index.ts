import { Database } from 'bun:sqlite';
import { Hono } from 'hono';
import { initDatabase } from './database/db';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { loginUser, registerUser } from './controllers/auth';
import {
  createTask,
  deleteTask,
  getSingleTask,
  getTasks,
  updateTask,
} from './controllers/tasks';

import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import { jwt } from 'hono/jwt';

const app = new Hono();
const db = initDatabase();

app.use('*', cors());
app.use('*', logger());

const auth = jwt({
  secret: Bun.env.JWT_SECRET || 'JWT_SECRET',
});

//Input validation
const registerUserSchema = z.object({
  username: z.string().min(3).max(25),
  password: z.string().min(6).max(20),
  role: z.enum(['user', 'admin']).optional(),
});

const loginUserSchema = z.object({
  username: z.string(),
  password: z.string(),
});
const tasksSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().optional(),
  //   user_id: z.number().int().positive(),
});

//registred route
app.post('/register', zValidator('json', registerUserSchema), c =>
  registerUser(c, db)
);
//login route
app.post('/login', zValidator('json', loginUserSchema), c => loginUser(c, db));

app.get('/', c => {
  return c.text('Hello, user and tasks managemenr using bun and Hono!');
});

//task routes
app.post('/tasks', auth, zValidator('json', tasksSchema), c =>
  createTask(c, db)
);
app.get('/tasks', auth, c => getTasks(c, db));
app.get('/tasks/:id', auth, c => getSingleTask(c, db));
app.put('/tasks/:id', auth, zValidator('json', tasksSchema), c =>
  updateTask(c, db)
);
app.delete('/tasks/:id', auth, c => deleteTask(c, db));

app.get('/db-test', c => {
  const result = db.query('SELECT sqlite_version()').get();

  return c.json({
    message: 'Database connection successfully',
    sqlite_version: result,
  });
});

export default app;
