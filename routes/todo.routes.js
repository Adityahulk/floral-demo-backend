import express from 'express';
import {createTodo,getTodos,getTodoById,deleteTodo,updateTodo,updateTodoStatus} from '../controllers/todo.controllers.js';

const route = express.Router();

route.get('/', (req, res) => {
  res.send("Todo server is running");
});
route.post('/addtodo',createTodo);
route.post('/todos', getTodos);
route.post('/todobyid', getTodoById);
route.put('/updatetodo',updateTodo);
route.delete('/deletetodo',deleteTodo);
route.patch('/updatetodostatus',updateTodoStatus)

export default route;