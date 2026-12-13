const express = require('express');
const axios = require('axios');
let books = require("./booksdb.js");
let isValid = require("./auth_users.js").isValid;
let users = require("./auth_users.js").users;
const public_users = express.Router();

const BASE_URL = "http://localhost:5000";

// Return all books whose field (author or title) matches value, ignoring case
const findBooksBy = (field, value) =>
  Object.entries(books)
    .filter(([, book]) => book[field].toLowerCase() === value.toLowerCase())
    .map(([isbn, book]) => ({ isbn, ...book }));

// Register a new user
public_users.post("/register", (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }
  if (!isValid(username)) {
    return res.status(409).json({ message: "User already exists" });
  }
  users.push({ username, password });
  return res.status(201).json({ message: "User successfully registered. Now you can login" });
});

// Get the book list available in the shop
public_users.get('/', (req, res) => {
  return res.status(200).send(JSON.stringify(books, null, 4));
});

// Get book details based on ISBN
public_users.get('/isbn/:isbn', (req, res) => {
  const book = books[req.params.isbn];
  if (!book) return res.status(404).json({ message: "Book not found" });
  return res.status(200).json(book);
});

// Get book details based on author
public_users.get('/author/:author', (req, res) => {
  const result = findBooksBy("author", req.params.author);
  if (!result.length) return res.status(404).json({ message: "No books found for this author" });
  return res.status(200).json({ booksbyauthor: result });
});

// Get all books based on title
public_users.get('/title/:title', (req, res) => {
  const result = findBooksBy("title", req.params.title);
  if (!result.length) return res.status(404).json({ message: "No books found with this title" });
  return res.status(200).json({ booksbytitle: result });
});

// Get book review
public_users.get('/review/:isbn', (req, res) => {
  const book = books[req.params.isbn];
  if (!book) return res.status(404).json({ message: "Book not found" });
  return res.status(200).json(book.reviews);
});

/* ------------------------------------------------------------------
 * The same four lookups implemented with Axios and async/await
 * ------------------------------------------------------------------ */

// Fetch all books
const getAllBooks = async () => {
  const response = await axios.get(`${BASE_URL}/`);
  return response.data;
};

// Fetch book details by ISBN
const getBookByISBN = async (isbn) => {
  const response = await axios.get(`${BASE_URL}/isbn/${encodeURIComponent(isbn)}`);
  return response.data;
};

// Fetch books by author
const getBooksByAuthor = async (author) => {
  const response = await axios.get(`${BASE_URL}/author/${encodeURIComponent(author)}`);
  return response.data;
};

// Fetch books by title
const getBooksByTitle = async (title) => {
  const response = await axios.get(`${BASE_URL}/title/${encodeURIComponent(title)}`);
  return response.data;
};

// Run an Axios lookup and pass its result or error on to the client
const sendResult = async (res, lookup) => {
  try {
    return res.status(200).json(await lookup());
  } catch (error) {
    const status = error.response ? error.response.status : 500;
    const message = error.response ? error.response.data.message : error.message;
    return res.status(status).json({ message });
  }
};

public_users.get('/async/books', (req, res) => sendResult(res, getAllBooks));
public_users.get('/async/isbn/:isbn', (req, res) => sendResult(res, () => getBookByISBN(req.params.isbn)));
public_users.get('/async/author/:author', (req, res) => sendResult(res, () => getBooksByAuthor(req.params.author)));
public_users.get('/async/title/:title', (req, res) => sendResult(res, () => getBooksByTitle(req.params.title)));

module.exports.general = public_users;
