import { describe, it, expect } from 'vitest';
import fc from 'fast-check';

/**
 * Task Count Validation Logic
 * 
 * This module tests the task count validation logic for the StartLabForm component.
 * According to Requirements 1.1, the system should accept 1-10 tasks and reject
 * requests with 0 tasks or more than 10 tasks.
 */

// Helper function to validate task count (extracted from StartLabForm logic)
const validateTaskCount = (tasks) => {
  const validTasks = tasks.filter(t => t.title && t.title.trim() !== '');
  
  if (validTasks.length === 0) {
    return {
      valid: false,
      error: 'Please add at least one task with a title'
    };
  }
  
  if (validTasks.length > 10) {
    return {
      valid: false,
      error: 'Cannot have more than 10 tasks'
    };
  }
  
  return {
    valid: true,
    error: null
  };
};

// Helper function to check if add task button should be enabled
const canAddTask = (currentTaskCount) => {
  return currentTaskCount < 10;
};

// Helper function to generate task objects
const generateTasks = (count) => {
  return Array.from({ length: count }, (_, i) => ({
    taskNumber: i + 1,
    title: `Task ${i + 1}`,
    description: ''
  }));
};

describe('StartLabForm - Task Count Validation', () => {

  // Feature: task-assignment-system, Property 1: Task Count Validation
  // **Validates: Requirements 1.1**
  describe('Property 1: Task Count Validation', () => {
    it('should accept task counts between 1 and 10 (inclusive)', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }),
          (taskCount) => {
            // Generate tasks with valid titles
            const tasks = generateTasks(taskCount);
            
            // Validate the task count
            const result = validateTaskCount(tasks);
            
            // Property: Valid task counts (1-10) should be accepted
            expect(result.valid).toBe(true);
            expect(result.error).toBeNull();
            
            // Property: The number of tasks should match the input
            expect(tasks.length).toBe(taskCount);
            
            // Property: All tasks should have non-empty titles
            tasks.forEach(task => {
              expect(task.title.trim()).not.toBe('');
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should reject task count of 0 (no tasks with titles)', () => {
      // Test with empty task array
      const emptyTasks = [];
      const result1 = validateTaskCount(emptyTasks);
      expect(result1.valid).toBe(false);
      expect(result1.error).toContain('at least one task');
      
      // Test with tasks that have empty titles
      const tasksWithEmptyTitles = [
        { taskNumber: 1, title: '', description: '' },
        { taskNumber: 2, title: '   ', description: '' }
      ];
      const result2 = validateTaskCount(tasksWithEmptyTitles);
      expect(result2.valid).toBe(false);
      expect(result2.error).toContain('at least one task');
    });

    it('should reject task counts greater than 10', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 11, max: 100 }),
          (invalidTaskCount) => {
            // Generate tasks with count > 10
            const tasks = generateTasks(invalidTaskCount);
            
            // Validate the task count
            const result = validateTaskCount(tasks);
            
            // Property: Task counts > 10 should be rejected
            expect(result.valid).toBe(false);
            expect(result.error).toContain('more than 10 tasks');
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should validate UI constraint: cannot add more than 10 tasks', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 20 }),
          (currentCount) => {
            // Property: Add button should be enabled only when count < 10
            const canAdd = canAddTask(currentCount);
            
            if (currentCount < 10) {
              expect(canAdd).toBe(true);
            } else {
              expect(canAdd).toBe(false);
            }
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should validate task count boundaries (edge cases)', () => {
      // Boundary: exactly 1 task (minimum valid)
      const oneTask = generateTasks(1);
      const result1 = validateTaskCount(oneTask);
      expect(result1.valid).toBe(true);
      expect(oneTask.length).toBe(1);
      
      // Boundary: exactly 10 tasks (maximum valid)
      const tenTasks = generateTasks(10);
      const result10 = validateTaskCount(tenTasks);
      expect(result10.valid).toBe(true);
      expect(tenTasks.length).toBe(10);
      
      // Boundary: 0 tasks (minimum invalid)
      const zeroTasks = [];
      const result0 = validateTaskCount(zeroTasks);
      expect(result0.valid).toBe(false);
      
      // Boundary: 11 tasks (minimum invalid above max)
      const elevenTasks = generateTasks(11);
      const result11 = validateTaskCount(elevenTasks);
      expect(result11.valid).toBe(false);
    });

    it('should handle mixed valid and invalid tasks', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 5 }), // valid tasks
          fc.integer({ min: 0, max: 5 }), // invalid tasks (empty titles)
          (validCount, invalidCount) => {
            // Generate mixed tasks
            const validTasks = generateTasks(validCount);
            const invalidTasks = Array.from({ length: invalidCount }, (_, i) => ({
              taskNumber: validCount + i + 1,
              title: '', // Empty title
              description: ''
            }));
            
            const allTasks = [...validTasks, ...invalidTasks];
            const result = validateTaskCount(allTasks);
            
            // Property: Only valid tasks (with non-empty titles) should count
            if (validCount === 0) {
              expect(result.valid).toBe(false);
            } else if (validCount <= 10) {
              expect(result.valid).toBe(true);
            } else {
              expect(result.valid).toBe(false);
            }
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should validate task structure consistency', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }),
          (taskCount) => {
            const tasks = generateTasks(taskCount);
            
            // Property: Task numbers should be sequential starting from 1
            tasks.forEach((task, index) => {
              expect(task.taskNumber).toBe(index + 1);
            });
            
            // Property: All tasks should have required fields
            tasks.forEach(task => {
              expect(task).toHaveProperty('taskNumber');
              expect(task).toHaveProperty('title');
              expect(task).toHaveProperty('description');
            });
          }
        ),
        { numRuns: 20 }
      );
    });
  });

  // Feature: task-assignment-system, Property 2: Task Required Fields
  // **Validates: Requirements 1.2**
  describe('Property 2: Task Required Fields', () => {
    // Helper function to validate task required fields
    const validateTaskRequiredFields = (task) => {
      // Task number is required
      if (task.taskNumber === undefined || task.taskNumber === null) {
        return {
          valid: false,
          error: 'Task number is required'
        };
      }
      
      // Task number must be a positive integer
      if (!Number.isInteger(task.taskNumber) || task.taskNumber < 1) {
        return {
          valid: false,
          error: 'Task number must be a positive integer'
        };
      }
      
      // Title is required
      if (!task.title || task.title.trim() === '') {
        return {
          valid: false,
          error: 'Task title is required'
        };
      }
      
      return {
        valid: true,
        error: null
      };
    };

    it('should require both task number and title', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 100 }), // task number
          fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim() !== ''), // non-empty title
          (taskNumber, title) => {
            // Generate a task with both required fields
            const task = {
              taskNumber,
              title,
              description: '' // optional field
            };
            
            // Validate the task
            const result = validateTaskRequiredFields(task);
            
            // Property: Tasks with both required fields should be valid
            expect(result.valid).toBe(true);
            expect(result.error).toBeNull();
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should reject tasks missing task number', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim() !== ''),
          (title) => {
            // Generate a task without task number
            const taskWithoutNumber = {
              title,
              description: ''
            };
            
            // Validate the task
            const result = validateTaskRequiredFields(taskWithoutNumber);
            
            // Property: Tasks without task number should be rejected
            expect(result.valid).toBe(false);
            expect(result.error).toContain('Task number is required');
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should reject tasks with invalid task numbers', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.constant(0),
            fc.integer({ max: -1 }),
            fc.double(),
            fc.constant(null)
          ),
          fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim() !== ''),
          (invalidTaskNumber, title) => {
            // Generate a task with invalid task number
            const task = {
              taskNumber: invalidTaskNumber,
              title,
              description: ''
            };
            
            // Validate the task
            const result = validateTaskRequiredFields(task);
            
            // Property: Tasks with invalid task numbers should be rejected
            expect(result.valid).toBe(false);
            expect(result.error).toBeTruthy();
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should reject tasks missing title', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 100 }),
          (taskNumber) => {
            // Generate a task without title
            const taskWithoutTitle = {
              taskNumber,
              description: 'Some description'
            };
            
            // Validate the task
            const result = validateTaskRequiredFields(taskWithoutTitle);
            
            // Property: Tasks without title should be rejected
            expect(result.valid).toBe(false);
            expect(result.error).toContain('title is required');
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should reject tasks with empty or whitespace-only titles', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 100 }),
          fc.oneof(
            fc.constant(''),
            fc.constant('   '),
            fc.constant('\t'),
            fc.constant('\n'),
            fc.constant('  \t  \n  ')
          ),
          (taskNumber, emptyTitle) => {
            // Generate a task with empty/whitespace title
            const task = {
              taskNumber,
              title: emptyTitle,
              description: ''
            };
            
            // Validate the task
            const result = validateTaskRequiredFields(task);
            
            // Property: Tasks with empty/whitespace titles should be rejected
            expect(result.valid).toBe(false);
            expect(result.error).toContain('title is required');
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should accept tasks with valid required fields and optional description', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 100 }),
          fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim() !== ''),
          fc.option(fc.string({ maxLength: 500 }), { nil: undefined }),
          (taskNumber, title, description) => {
            // Generate a task with required fields and optional description
            const task = {
              taskNumber,
              title,
              description: description || ''
            };
            
            // Validate the task
            const result = validateTaskRequiredFields(task);
            
            // Property: Tasks with valid required fields should be accepted
            // regardless of whether description is present
            expect(result.valid).toBe(true);
            expect(result.error).toBeNull();
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should validate edge cases for required fields', () => {
      // Edge case: minimum valid task number (1)
      const minTask = {
        taskNumber: 1,
        title: 'T',
        description: ''
      };
      expect(validateTaskRequiredFields(minTask).valid).toBe(true);
      
      // Edge case: large task number
      const largeNumberTask = {
        taskNumber: 999,
        title: 'Task',
        description: ''
      };
      expect(validateTaskRequiredFields(largeNumberTask).valid).toBe(true);
      
      // Edge case: title with only one character
      const shortTitleTask = {
        taskNumber: 1,
        title: 'A',
        description: ''
      };
      expect(validateTaskRequiredFields(shortTitleTask).valid).toBe(true);
      
      // Edge case: title with special characters
      const specialCharTask = {
        taskNumber: 1,
        title: 'Task #1: @Special!',
        description: ''
      };
      expect(validateTaskRequiredFields(specialCharTask).valid).toBe(true);
      
      // Edge case: missing both required fields
      const emptyTask = {
        description: 'Only description'
      };
      expect(validateTaskRequiredFields(emptyTask).valid).toBe(false);
    });

    it('should validate that description is optional', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 100 }),
          fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim() !== ''),
          (taskNumber, title) => {
            // Generate tasks with and without description
            const taskWithoutDescription = {
              taskNumber,
              title
            };
            
            const taskWithEmptyDescription = {
              taskNumber,
              title,
              description: ''
            };
            
            const taskWithDescription = {
              taskNumber,
              title,
              description: 'Some description'
            };
            
            // Property: All variations should be valid
            expect(validateTaskRequiredFields(taskWithoutDescription).valid).toBe(true);
            expect(validateTaskRequiredFields(taskWithEmptyDescription).valid).toBe(true);
            expect(validateTaskRequiredFields(taskWithDescription).valid).toBe(true);
          }
        ),
        { numRuns: 20 }
      );
    });
  });

  // Feature: task-assignment-system, Property 4: Task Storage Round-Trip
  // **Validates: Requirements 1.5**
  describe('Property 4: Task Storage Round-Trip', () => {
    // Helper function to simulate storing tasks to Firebase format
    const storeTasks = (tasks) => {
      const tasksObject = {};
      tasks.forEach(task => {
        const taskId = `task_${task.taskNumber}`;
        tasksObject[taskId] = {
          taskId,
          taskNumber: task.taskNumber,
          title: task.title.trim(),
          description: task.description ? task.description.trim() : null
        };
      });
      return tasksObject;
    };

    // Helper function to simulate retrieving tasks from Firebase format
    const retrieveTasks = (tasksObject) => {
      return Object.values(tasksObject).sort((a, b) => a.taskNumber - b.taskNumber);
    };

    // Helper function to check if two tasks are equivalent
    const tasksAreEquivalent = (original, retrieved) => {
      if (original.taskNumber !== retrieved.taskNumber) return false;
      if (original.title.trim() !== retrieved.title) return false;
      
      // Handle description: empty string and null should be equivalent
      const origDesc = original.description ? original.description.trim() : null;
      const retrDesc = retrieved.description;
      
      return origDesc === retrDesc || ((!origDesc || origDesc === '') && !retrDesc);
    };

    it('should preserve task data through storage and retrieval round-trip', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }),
          (taskCount) => {
            // Generate valid tasks
            const originalTasks = generateTasks(taskCount);
            
            // Store tasks (convert to Firebase format)
            const storedTasks = storeTasks(originalTasks);
            
            // Retrieve tasks (convert back from Firebase format)
            const retrievedTasks = retrieveTasks(storedTasks);
            
            // Property: Number of tasks should be preserved
            expect(retrievedTasks.length).toBe(originalTasks.length);
            
            // Property: Each task should be equivalent after round-trip
            originalTasks.forEach((originalTask, index) => {
              const retrievedTask = retrievedTasks[index];
              expect(tasksAreEquivalent(originalTask, retrievedTask)).toBe(true);
            });
            
            // Property: Task order should be preserved (by task number)
            retrievedTasks.forEach((task, index) => {
              expect(task.taskNumber).toBe(index + 1);
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should preserve task titles with various characters', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              taskNumber: fc.integer({ min: 1, max: 10 }),
              title: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim() !== ''),
              description: fc.string({ maxLength: 500 })
            }),
            { minLength: 1, maxLength: 10 }
          ).map((tasks, index) => 
            // Ensure unique task numbers
            tasks.map((task, i) => ({ ...task, taskNumber: i + 1 }))
          ),
          (tasks) => {
            // Store and retrieve
            const storedTasks = storeTasks(tasks);
            const retrievedTasks = retrieveTasks(storedTasks);
            
            // Property: All titles should be preserved exactly (after trimming)
            tasks.forEach((originalTask, index) => {
              expect(retrievedTasks[index].title).toBe(originalTask.title.trim());
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should handle optional descriptions correctly in round-trip', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }),
          fc.array(fc.boolean(), { minLength: 1, maxLength: 10 }),
          (taskCount, hasDescriptionFlags) => {
            // Generate tasks with some having descriptions and some not
            const tasks = Array.from({ length: taskCount }, (_, i) => ({
              taskNumber: i + 1,
              title: `Task ${i + 1}`,
              description: hasDescriptionFlags[i % hasDescriptionFlags.length] 
                ? `Description for task ${i + 1}` 
                : ''
            }));
            
            // Store and retrieve
            const storedTasks = storeTasks(tasks);
            const retrievedTasks = retrieveTasks(storedTasks);
            
            // Property: Tasks with descriptions should preserve them
            // Tasks without descriptions should have null
            tasks.forEach((originalTask, index) => {
              const retrievedTask = retrievedTasks[index];
              
              if (originalTask.description && originalTask.description.trim() !== '') {
                expect(retrievedTask.description).toBe(originalTask.description.trim());
              } else {
                expect(retrievedTask.description).toBeNull();
              }
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should preserve task IDs in correct format', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }),
          (taskCount) => {
            const tasks = generateTasks(taskCount);
            const storedTasks = storeTasks(tasks);
            
            // Property: Each task should have a taskId in format "task_{taskNumber}"
            Object.entries(storedTasks).forEach(([key, task]) => {
              expect(key).toBe(`task_${task.taskNumber}`);
              expect(task.taskId).toBe(`task_${task.taskNumber}`);
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should handle edge cases in round-trip', () => {
      // Edge case: Single task
      const singleTask = [{ taskNumber: 1, title: 'Single Task', description: '' }];
      const stored1 = storeTasks(singleTask);
      const retrieved1 = retrieveTasks(stored1);
      expect(retrieved1.length).toBe(1);
      expect(retrieved1[0].title).toBe('Single Task');
      
      // Edge case: Maximum tasks (10)
      const maxTasks = generateTasks(10);
      const stored10 = storeTasks(maxTasks);
      const retrieved10 = retrieveTasks(stored10);
      expect(retrieved10.length).toBe(10);
      
      // Edge case: Task with very long title
      const longTitleTask = [{
        taskNumber: 1,
        title: 'A'.repeat(100),
        description: ''
      }];
      const storedLong = storeTasks(longTitleTask);
      const retrievedLong = retrieveTasks(storedLong);
      expect(retrievedLong[0].title).toBe('A'.repeat(100));
      
      // Edge case: Task with special characters in title
      const specialTask = [{
        taskNumber: 1,
        title: 'Task #1: @Special! & <Test>',
        description: 'Description with "quotes" and \'apostrophes\''
      }];
      const storedSpecial = storeTasks(specialTask);
      const retrievedSpecial = retrieveTasks(storedSpecial);
      expect(retrievedSpecial[0].title).toBe('Task #1: @Special! & <Test>');
      expect(retrievedSpecial[0].description).toBe('Description with "quotes" and \'apostrophes\'');
      
      // Edge case: Task with whitespace that should be trimmed
      const whitespaceTask = [{
        taskNumber: 1,
        title: '  Task with spaces  ',
        description: '  Description with spaces  '
      }];
      const storedWhitespace = storeTasks(whitespaceTask);
      const retrievedWhitespace = retrieveTasks(storedWhitespace);
      expect(retrievedWhitespace[0].title).toBe('Task with spaces');
      expect(retrievedWhitespace[0].description).toBe('Description with spaces');
    });

    it('should maintain data integrity for all task fields', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              taskNumber: fc.integer({ min: 1, max: 10 }),
              title: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim() !== ''),
              description: fc.option(fc.string({ maxLength: 500 }), { nil: undefined })
            }),
            { minLength: 1, maxLength: 10 }
          ).map((tasks) => 
            // Ensure unique sequential task numbers
            tasks.map((task, i) => ({ ...task, taskNumber: i + 1 }))
          ),
          (tasks) => {
            // Store and retrieve
            const storedTasks = storeTasks(tasks);
            const retrievedTasks = retrieveTasks(storedTasks);
            
            // Property: All required fields should be present in retrieved tasks
            retrievedTasks.forEach(task => {
              expect(task).toHaveProperty('taskId');
              expect(task).toHaveProperty('taskNumber');
              expect(task).toHaveProperty('title');
              expect(task).toHaveProperty('description');
              
              // Property: taskId should match expected format
              expect(task.taskId).toBe(`task_${task.taskNumber}`);
              
              // Property: taskNumber should be a positive integer
              expect(Number.isInteger(task.taskNumber)).toBe(true);
              expect(task.taskNumber).toBeGreaterThan(0);
              
              // Property: title should be non-empty string
              expect(typeof task.title).toBe('string');
              expect(task.title.trim()).not.toBe('');
              
              // Property: description should be string or null
              expect(task.description === null || typeof task.description === 'string').toBe(true);
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should preserve task order after round-trip', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.integer({ min: 1, max: 100 }),
            { minLength: 1, maxLength: 10 }
          ).map(numbers => 
            // Create tasks with shuffled numbers, then sort them
            numbers.map((num, i) => ({
              taskNumber: i + 1,
              title: `Task ${i + 1}`,
              description: ''
            }))
          ),
          (tasks) => {
            // Store and retrieve
            const storedTasks = storeTasks(tasks);
            const retrievedTasks = retrieveTasks(storedTasks);
            
            // Property: Retrieved tasks should be in ascending order by taskNumber
            for (let i = 1; i < retrievedTasks.length; i++) {
              expect(retrievedTasks[i].taskNumber).toBeGreaterThan(retrievedTasks[i - 1].taskNumber);
            }
            
            // Property: Task numbers should be sequential starting from 1
            retrievedTasks.forEach((task, index) => {
              expect(task.taskNumber).toBe(index + 1);
            });
          }
        ),
        { numRuns: 20 }
      );
    });
  });
});
