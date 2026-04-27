import { asyncHandler } from "../middlewares/asyncHandler.js";
import Todo from "../models/todo.model.js";

export const createTodo = asyncHandler(async (req, res) => {
    const { title, description } = req.body;
    const todo = new Todo({ title, description });
    if (!title || !title.trim() || !description || !description.trim()) {
        return res.status(400).json({ message: "Title and description are required", success: false });
    }
    await todo.save();
    res.status(201).json({ message: "Todo created successfully", success: true, todo });

});

export const getTodos = asyncHandler(async (req, res) => {
    const { search, sort, page, limit } = req.body;
    const basequery = {};

    if (search && search.trim()) {
        basequery.title = { $regex: search, $options: 'i' }
    }
    const sortOptions = {};
    if (sort && sort.trim()) {
        if (sort === "asc") {
            sortOptions.createdAt = 1;
        } else sortOptions.createdAt = -1;
    }
    const skip = (page - 1) * limit;

    const todos = await Todo.find(basequery)
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit));
    res.status(200).json({ message: "Todos retrieved successfully", success: true, todos });



});

export const getTodoById = asyncHandler(async (req, res) => {
    const { id } = req.body;
    const todo = await Todo.findById(id);
    if (!todo) {
        return res.status(404).json({ message: "Todo not found", success: false });
    }
    res.status(200).json({ message: "Todo retrieved successfully", success: true, todo });

});

export const updateTodo = asyncHandler(async (req, res) => {
    const { id, title, description, isCompleted } = req.body;
    const todo = await Todo.findById(id);
    if (!todo) {
        return res.status(404).json({ message: "Todo not found", success: false });
    }
    todo.title = title;
    todo.description = description;
    todo.isCompleted = isCompleted;
    await todo.save();
    res.status(200).json({ message: "Todo updated successfully", success: true, todo });


});

export const updateTodoStatus = asyncHandler(async (req, res) => {
    const { id, isCompleted } = req.body;
    const todo = await Todo.findById(id);
    if (!todo) {
        return res.status(404).json({ message: "Todo not found", success: false });
    }
    todo.isCompleted = isCompleted;
    await todo.save();
    res.status(200).json({ message: "Todo status updated successfully", success: true, todo });

});

export const deleteTodo = asyncHandler(async (req, res) => {
    const { id } = req.body;
    const todo = await Todo.findByIdAndDelete(id);
    if (!todo) {
        return res.status(404).json({ message: "Todo not found", success: false });
    }
    res.status(200).json({ message: "Todo deleted successfully", success: true, todo });

});

