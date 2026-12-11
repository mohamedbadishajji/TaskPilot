package com.taskpilot.exception;

// 409: the request clashes with the current state (e.g. someone else edited the task first).
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
