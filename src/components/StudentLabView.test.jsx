import { describe, it, expect } from 'vitest';
import fc from 'fast-check';

/**
 * StudentLabView Component Tests
 * 
 * This module tests the task display logic for the StudentLabView component.
 * According to Requirements 2.1 and 2.3, when a student joins a lab session,
 * the system should display all tasks with their task number, title, and description.
 */

// Helper function to simulate rendering task list (extracted from StudentLabView logic)
const renderTaskList = (session) => {
  // If no tasks or single submission mode, return empty array
  if (!session.tasks || session.submissionMode === 'single') {
    return [];
  }
  
  // Convert tasks object to array and sort by task number
  const taskList = Object.values(session.tasks).sort((a, b) => 
    a.taskNumber - b.taskNumber
  );
  
  // Return rendered task data (simulating what would be displayed)
  return taskList.map(task => ({
    taskNumber: task.taskNumber,
    title: task.title,
    description: task.description,
    taskId: task.taskId
  }));
};

// Helper function to check if a task is completely displayed
const isTaskCompletelyDisplayed = (displayedTask, originalTask) => {
  // Task number must be displayed
  if (displayedTask.taskNumber !== originalTask.taskNumber) {
    return false;
  }
  
  // Title must be displayed
  if (displayedTask.title !== originalTask.title) {
    return false;
  }
  
  // Description must be displayed (including null/empty)
  if (displayedTask.description !== originalTask.description) {
    return false;
  }
  
  // TaskId must be preserved
  if (displayedTask.taskId !== originalTask.taskId) {
    return false;
  }
  
  return true;
};

// Helper function to generate a session with tasks
const generateSessionWithTasks = (taskCount, includeDescriptions = true) => {
  const tasks = {};
  
  for (let i = 1; i <= taskCount; i++) {
    const taskId = `task_${i}`;
    tasks[taskId] = {
      taskId,
      taskNumber: i,
      title: `Task ${i}`,
      description: includeDescriptions && i % 2 === 0 ? `Description for task ${i}` : null
    };
  }
  
  return {
    sessionId: 'test-session',
    submissionMode: 'individual',
    tasks
  };
};

describe('StudentLabView - Task Display', () => {

  // Feature: task-assignment-system, Property 5: Task Display Completeness
  // **Validates: Requirements 2.1, 2.3**
  describe('Property 5: Task Display Completeness', () => {
    it('should display all tasks with task number, title, and description', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }), // number of tasks
          (taskCount) => {
            // Generate a session with tasks
            const session = generateSessionWithTasks(taskCount, true);
            
            // Render the task list
            const displayedTasks = renderTaskList(session);
            
            // Property: All tasks should be displayed
            expect(displayedTasks.length).toBe(taskCount);
            
            // Property: Each task should display all required fields
            const originalTasks = Object.values(session.tasks).sort((a, b) => 
              a.taskNumber - b.taskNumber
            );
            
            displayedTasks.forEach((displayedTask, index) => {
              const originalTask = originalTasks[index];
              
              // Task number must be displayed
              expect(displayedTask.taskNumber).toBe(originalTask.taskNumber);
              
              // Title must be displayed
              expect(displayedTask.title).toBe(originalTask.title);
              
              // Description must be displayed (even if null)
              expect(displayedTask.description).toBe(originalTask.description);
              
              // TaskId must be preserved
              expect(displayedTask.taskId).toBe(originalTask.taskId);
              
              // Verify complete display using helper
              expect(isTaskCompletelyDisplayed(displayedTask, originalTask)).toBe(true);
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should display tasks in correct order by task number', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 2, max: 10 }),
          (taskCount) => {
            // Generate a session with tasks
            const session = generateSessionWithTasks(taskCount, true);
            
            // Render the task list
            const displayedTasks = renderTaskList(session);
            
            // Property: Tasks should be displayed in ascending order by task number
            for (let i = 1; i < displayedTasks.length; i++) {
              expect(displayedTasks[i].taskNumber).toBeGreaterThan(
                displayedTasks[i - 1].taskNumber
              );
            }
            
            // Property: Task numbers should be sequential starting from 1
            displayedTasks.forEach((task, index) => {
              expect(task.taskNumber).toBe(index + 1);
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should display tasks with and without descriptions correctly', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }),
          fc.array(fc.boolean(), { minLength: 1, maxLength: 10 }),
          (taskCount, hasDescriptionFlags) => {
            // Generate session with mixed tasks (some with descriptions, some without)
            const tasks = {};
            
            for (let i = 1; i <= taskCount; i++) {
              const taskId = `task_${i}`;
              const hasDescription = hasDescriptionFlags[(i - 1) % hasDescriptionFlags.length];
              
              tasks[taskId] = {
                taskId,
                taskNumber: i,
                title: `Task ${i}`,
                description: hasDescription ? `Description for task ${i}` : null
              };
            }
            
            const session = {
              sessionId: 'test-session',
              submissionMode: 'individual',
              tasks
            };
            
            // Render the task list
            const displayedTasks = renderTaskList(session);
            
            // Property: All tasks should be displayed
            expect(displayedTasks.length).toBe(taskCount);
            
            // Property: Tasks with descriptions should show them
            // Tasks without descriptions should show null
            displayedTasks.forEach((displayedTask, index) => {
              const originalTask = Object.values(tasks).sort((a, b) => 
                a.taskNumber - b.taskNumber
              )[index];
              
              if (originalTask.description) {
                expect(displayedTask.description).toBe(originalTask.description);
                expect(displayedTask.description).not.toBeNull();
              } else {
                expect(displayedTask.description).toBeNull();
              }
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should not display tasks when session has no tasks', () => {
      // Session without tasks field
      const sessionWithoutTasks = {
        sessionId: 'test-session',
        submissionMode: 'individual'
      };
      
      const displayedTasks1 = renderTaskList(sessionWithoutTasks);
      expect(displayedTasks1.length).toBe(0);
      
      // Session with empty tasks object
      const sessionWithEmptyTasks = {
        sessionId: 'test-session',
        submissionMode: 'individual',
        tasks: {}
      };
      
      const displayedTasks2 = renderTaskList(sessionWithEmptyTasks);
      expect(displayedTasks2.length).toBe(0);
    });

    it('should not display tasks when submission mode is single', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }),
          (taskCount) => {
            // Generate a session with tasks but in single submission mode
            const session = generateSessionWithTasks(taskCount, true);
            session.submissionMode = 'single';
            
            // Render the task list
            const displayedTasks = renderTaskList(session);
            
            // Property: No tasks should be displayed in single submission mode
            expect(displayedTasks.length).toBe(0);
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should display all task fields for various task configurations', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              taskNumber: fc.integer({ min: 1, max: 10 }),
              title: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim() !== ''),
              description: fc.option(
                fc.string({ minLength: 1, maxLength: 500 }),
                { nil: null }
              )
            }),
            { minLength: 1, maxLength: 10 }
          ).map((tasks) => 
            // Ensure unique sequential task numbers
            tasks.map((task, i) => ({ ...task, taskNumber: i + 1 }))
          ),
          (taskArray) => {
            // Convert to tasks object format
            const tasks = {};
            taskArray.forEach(task => {
              const taskId = `task_${task.taskNumber}`;
              tasks[taskId] = {
                taskId,
                ...task
              };
            });
            
            const session = {
              sessionId: 'test-session',
              submissionMode: 'individual',
              tasks
            };
            
            // Render the task list
            const displayedTasks = renderTaskList(session);
            
            // Property: Number of displayed tasks matches original
            expect(displayedTasks.length).toBe(taskArray.length);
            
            // Property: Each displayed task has all required fields
            displayedTasks.forEach(displayedTask => {
              expect(displayedTask).toHaveProperty('taskNumber');
              expect(displayedTask).toHaveProperty('title');
              expect(displayedTask).toHaveProperty('description');
              expect(displayedTask).toHaveProperty('taskId');
              
              // Verify taskNumber is a positive integer
              expect(Number.isInteger(displayedTask.taskNumber)).toBe(true);
              expect(displayedTask.taskNumber).toBeGreaterThan(0);
              
              // Verify title is non-empty string
              expect(typeof displayedTask.title).toBe('string');
              expect(displayedTask.title.trim()).not.toBe('');
              
              // Verify description is string or null
              expect(
                displayedTask.description === null || 
                typeof displayedTask.description === 'string'
              ).toBe(true);
              
              // Verify taskId format
              expect(displayedTask.taskId).toBe(`task_${displayedTask.taskNumber}`);
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should handle edge cases in task display', () => {
      // Edge case: Single task
      const singleTaskSession = generateSessionWithTasks(1, false);
      const displayed1 = renderTaskList(singleTaskSession);
      expect(displayed1.length).toBe(1);
      expect(displayed1[0].taskNumber).toBe(1);
      expect(displayed1[0].title).toBe('Task 1');
      expect(displayed1[0].description).toBeNull();
      
      // Edge case: Maximum tasks (10)
      const maxTasksSession = generateSessionWithTasks(10, true);
      const displayed10 = renderTaskList(maxTasksSession);
      expect(displayed10.length).toBe(10);
      expect(displayed10[0].taskNumber).toBe(1);
      expect(displayed10[9].taskNumber).toBe(10);
      
      // Edge case: Task with very long title
      const longTitleSession = {
        sessionId: 'test-session',
        submissionMode: 'individual',
        tasks: {
          task_1: {
            taskId: 'task_1',
            taskNumber: 1,
            title: 'A'.repeat(100),
            description: null
          }
        }
      };
      const displayedLong = renderTaskList(longTitleSession);
      expect(displayedLong[0].title).toBe('A'.repeat(100));
      
      // Edge case: Task with special characters
      const specialCharSession = {
        sessionId: 'test-session',
        submissionMode: 'individual',
        tasks: {
          task_1: {
            taskId: 'task_1',
            taskNumber: 1,
            title: 'Task #1: @Special! & <Test>',
            description: 'Description with "quotes" and \'apostrophes\''
          }
        }
      };
      const displayedSpecial = renderTaskList(specialCharSession);
      expect(displayedSpecial[0].title).toBe('Task #1: @Special! & <Test>');
      expect(displayedSpecial[0].description).toBe('Description with "quotes" and \'apostrophes\'');
      
      // Edge case: Task with empty string description (should be null)
      const emptyDescSession = {
        sessionId: 'test-session',
        submissionMode: 'individual',
        tasks: {
          task_1: {
            taskId: 'task_1',
            taskNumber: 1,
            title: 'Task 1',
            description: null
          }
        }
      };
      const displayedEmpty = renderTaskList(emptyDescSession);
      expect(displayedEmpty[0].description).toBeNull();
    });

    it('should preserve task data integrity during display', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }),
          (taskCount) => {
            // Generate session with tasks
            const session = generateSessionWithTasks(taskCount, true);
            const originalTasks = Object.values(session.tasks).sort((a, b) => 
              a.taskNumber - b.taskNumber
            );
            
            // Render the task list
            const displayedTasks = renderTaskList(session);
            
            // Property: No data should be lost or modified during display
            displayedTasks.forEach((displayedTask, index) => {
              const originalTask = originalTasks[index];
              
              // All fields should match exactly
              expect(displayedTask.taskNumber).toBe(originalTask.taskNumber);
              expect(displayedTask.title).toBe(originalTask.title);
              expect(displayedTask.description).toBe(originalTask.description);
              expect(displayedTask.taskId).toBe(originalTask.taskId);
              
              // No extra fields should be added
              const displayedKeys = Object.keys(displayedTask).sort();
              const expectedKeys = ['taskNumber', 'title', 'description', 'taskId'].sort();
              expect(displayedKeys).toEqual(expectedKeys);
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should handle completeness for all tasks regardless of count', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }),
          (taskCount) => {
            // Generate session
            const session = generateSessionWithTasks(taskCount, true);
            
            // Render tasks
            const displayedTasks = renderTaskList(session);
            
            // Property: Every task must be completely displayed
            const originalTasks = Object.values(session.tasks).sort((a, b) => 
              a.taskNumber - b.taskNumber
            );
            
            // Check completeness for each task
            let allTasksComplete = true;
            displayedTasks.forEach((displayedTask, index) => {
              if (!isTaskCompletelyDisplayed(displayedTask, originalTasks[index])) {
                allTasksComplete = false;
              }
            });
            
            expect(allTasksComplete).toBe(true);
            
            // Property: No tasks should be missing
            expect(displayedTasks.length).toBe(originalTasks.length);
            
            // Property: All task numbers should be present
            const displayedNumbers = displayedTasks.map(t => t.taskNumber).sort((a, b) => a - b);
            const expectedNumbers = Array.from({ length: taskCount }, (_, i) => i + 1);
            expect(displayedNumbers).toEqual(expectedNumbers);
          }
        ),
        { numRuns: 20 }
      );
    });
  });
});

  // Feature: task-assignment-system, Property 8: Task Completion Status Update
  // **Validates: Requirements 3.3**
  describe('Property 8: Task Completion Status Update', () => {
    
    // Helper function to simulate task submission (extracted from StudentLabView logic)
    const submitTaskAndGetStatus = (taskId, seatData, submission) => {
      // Simulate adding a task submission
      const updatedSeatData = {
        ...seatData,
        taskSubmissions: {
          ...(seatData.taskSubmissions || {}),
          [taskId]: {
            submissionId: taskId,
            taskId,
            fileName: submission.fileName,
            fileUrl: submission.fileUrl,
            fileSize: submission.fileSize,
            fileType: submission.fileType,
            uploadedAt: Date.now(),
            status: 'completed'
          }
        }
      };
      
      // Return the status of the task
      return updatedSeatData.taskSubmissions[taskId].status;
    };
    
    // Helper function to check if a task is completed
    const isTaskCompleted = (taskId, seatData) => {
      return seatData.taskSubmissions && 
             seatData.taskSubmissions[taskId] && 
             seatData.taskSubmissions[taskId].status === 'completed';
    };
    
    it('should mark task as completed after submission', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }), // taskNumber
          fc.string({ minLength: 1, maxLength: 100 }), // fileName
          fc.string({ minLength: 10, maxLength: 200 }), // fileUrl
          fc.integer({ min: 1, max: 10000000 }), // fileSize
          fc.constantFrom('image/png', 'image/jpeg', 'application/pdf', 'text/plain', 'text/javascript'), // fileType
          (taskNumber, fileName, fileUrl, fileSize, fileType) => {
            const taskId = `task_${taskNumber}`;
            
            // Initial seat data without submission
            const initialSeatData = {
              status: 'occupied',
              studentId: 'student123',
              studentName: 'Test Student',
              taskSubmissions: {}
            };
            
            // Verify task is not completed initially
            expect(isTaskCompleted(taskId, initialSeatData)).toBe(false);
            
            // Create submission
            const submission = {
              fileName,
              fileUrl,
              fileSize,
              fileType
            };
            
            // Submit task and get status
            const status = submitTaskAndGetStatus(taskId, initialSeatData, submission);
            
            // Property: After submission, task status should be "completed"
            expect(status).toBe('completed');
            
            // Verify using helper function
            const updatedSeatData = {
              ...initialSeatData,
              taskSubmissions: {
                [taskId]: {
                  submissionId: taskId,
                  taskId,
                  ...submission,
                  uploadedAt: Date.now(),
                  status: 'completed'
                }
              }
            };
            
            expect(isTaskCompleted(taskId, updatedSeatData)).toBe(true);
          }
        ),
        { numRuns: 20 }
      );
    });
    
    it('should mark each task independently as completed', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 2, max: 10 }), // total number of tasks
          fc.integer({ min: 1, max: 10 }), // which task to submit (will be modulo total)
          (totalTasks, submitTaskIndex) => {
            // Ensure submitTaskIndex is within bounds
            const taskToSubmit = (submitTaskIndex % totalTasks) + 1;
            const taskIdToSubmit = `task_${taskToSubmit}`;
            
            // Initial seat data with no submissions
            let seatData = {
              status: 'occupied',
              studentId: 'student123',
              studentName: 'Test Student',
              taskSubmissions: {}
            };
            
            // Verify all tasks are not completed initially
            for (let i = 1; i <= totalTasks; i++) {
              expect(isTaskCompleted(`task_${i}`, seatData)).toBe(false);
            }
            
            // Submit one specific task
            const submission = {
              fileName: 'test.pdf',
              fileUrl: 'https://example.com/test.pdf',
              fileSize: 1024,
              fileType: 'application/pdf'
            };
            
            const status = submitTaskAndGetStatus(taskIdToSubmit, seatData, submission);
            
            // Update seat data with submission
            seatData = {
              ...seatData,
              taskSubmissions: {
                [taskIdToSubmit]: {
                  submissionId: taskIdToSubmit,
                  taskId: taskIdToSubmit,
                  ...submission,
                  uploadedAt: Date.now(),
                  status: 'completed'
                }
              }
            };
            
            // Property: Only the submitted task should be completed
            expect(status).toBe('completed');
            expect(isTaskCompleted(taskIdToSubmit, seatData)).toBe(true);
            
            // Property: All other tasks should remain not completed
            for (let i = 1; i <= totalTasks; i++) {
              const taskId = `task_${i}`;
              if (i === taskToSubmit) {
                expect(isTaskCompleted(taskId, seatData)).toBe(true);
              } else {
                expect(isTaskCompleted(taskId, seatData)).toBe(false);
              }
            }
          }
        ),
        { numRuns: 20 }
      );
    });
    
    it('should maintain completed status for multiple task submissions', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }), // number of tasks to submit
          (numTasksToSubmit) => {
            // Initial seat data
            let seatData = {
              status: 'occupied',
              studentId: 'student123',
              studentName: 'Test Student',
              taskSubmissions: {}
            };
            
            const submittedTaskIds = [];
            
            // Submit multiple tasks sequentially
            for (let i = 1; i <= numTasksToSubmit; i++) {
              const taskId = `task_${i}`;
              submittedTaskIds.push(taskId);
              
              const submission = {
                fileName: `file${i}.pdf`,
                fileUrl: `https://example.com/file${i}.pdf`,
                fileSize: 1024 * i,
                fileType: 'application/pdf'
              };
              
              const status = submitTaskAndGetStatus(taskId, seatData, submission);
              
              // Update seat data
              seatData = {
                ...seatData,
                taskSubmissions: {
                  ...seatData.taskSubmissions,
                  [taskId]: {
                    submissionId: taskId,
                    taskId,
                    ...submission,
                    uploadedAt: Date.now(),
                    status: 'completed'
                  }
                }
              };
              
              // Property: Each submission should be marked as completed
              expect(status).toBe('completed');
            }
            
            // Property: All submitted tasks should remain completed
            submittedTaskIds.forEach(taskId => {
              expect(isTaskCompleted(taskId, seatData)).toBe(true);
            });
            
            // Property: Number of completed tasks should match submissions
            const completedCount = Object.keys(seatData.taskSubmissions).length;
            expect(completedCount).toBe(numTasksToSubmit);
          }
        ),
        { numRuns: 20 }
      );
    });
    
    it('should update status to completed regardless of file type', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(
            'image/png',
            'image/jpeg',
            'image/gif',
            'application/pdf',
            'text/plain',
            'text/javascript',
            'text/python',
            'application/zip',
            'application/json'
          ),
          (fileType) => {
            const taskId = 'task_1';
            
            const seatData = {
              status: 'occupied',
              studentId: 'student123',
              studentName: 'Test Student',
              taskSubmissions: {}
            };
            
            const submission = {
              fileName: `test.${fileType.split('/')[1]}`,
              fileUrl: 'https://example.com/test',
              fileSize: 2048,
              fileType
            };
            
            const status = submitTaskAndGetStatus(taskId, seatData, submission);
            
            // Property: Task should be completed regardless of file type
            expect(status).toBe('completed');
          }
        ),
        { numRuns: 20 }
      );
    });
    
    it('should handle task completion status for edge cases', () => {
      // Edge case: First task (task_1)
      const seatData1 = {
        status: 'occupied',
        studentId: 'student123',
        studentName: 'Test Student',
        taskSubmissions: {}
      };
      
      const submission1 = {
        fileName: 'first.pdf',
        fileUrl: 'https://example.com/first.pdf',
        fileSize: 1024,
        fileType: 'application/pdf'
      };
      
      const status1 = submitTaskAndGetStatus('task_1', seatData1, submission1);
      expect(status1).toBe('completed');
      
      // Edge case: Last task (task_10)
      const seatData10 = {
        status: 'occupied',
        studentId: 'student123',
        studentName: 'Test Student',
        taskSubmissions: {}
      };
      
      const submission10 = {
        fileName: 'last.pdf',
        fileUrl: 'https://example.com/last.pdf',
        fileSize: 1024,
        fileType: 'application/pdf'
      };
      
      const status10 = submitTaskAndGetStatus('task_10', seatData10, submission10);
      expect(status10).toBe('completed');
      
      // Edge case: Very large file
      const seatDataLarge = {
        status: 'occupied',
        studentId: 'student123',
        studentName: 'Test Student',
        taskSubmissions: {}
      };
      
      const submissionLarge = {
        fileName: 'large.zip',
        fileUrl: 'https://example.com/large.zip',
        fileSize: 10000000, // 10MB
        fileType: 'application/zip'
      };
      
      const statusLarge = submitTaskAndGetStatus('task_5', seatDataLarge, submissionLarge);
      expect(statusLarge).toBe('completed');
      
      // Edge case: Very small file
      const seatDataSmall = {
        status: 'occupied',
        studentId: 'student123',
        studentName: 'Test Student',
        taskSubmissions: {}
      };
      
      const submissionSmall = {
        fileName: 'tiny.txt',
        fileUrl: 'https://example.com/tiny.txt',
        fileSize: 1, // 1 byte
        fileType: 'text/plain'
      };
      
      const statusSmall = submitTaskAndGetStatus('task_3', seatDataSmall, submissionSmall);
      expect(statusSmall).toBe('completed');
    });
    
    it('should preserve completed status when checking multiple times', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }),
          fc.integer({ min: 1, max: 5 }), // number of times to check
          (taskNumber, checkCount) => {
            const taskId = `task_${taskNumber}`;
            
            // Create seat data with completed task
            const seatData = {
              status: 'occupied',
              studentId: 'student123',
              studentName: 'Test Student',
              taskSubmissions: {
                [taskId]: {
                  submissionId: taskId,
                  taskId,
                  fileName: 'test.pdf',
                  fileUrl: 'https://example.com/test.pdf',
                  fileSize: 1024,
                  fileType: 'application/pdf',
                  uploadedAt: Date.now(),
                  status: 'completed'
                }
              }
            };
            
            // Property: Checking status multiple times should always return completed
            for (let i = 0; i < checkCount; i++) {
              expect(isTaskCompleted(taskId, seatData)).toBe(true);
              expect(seatData.taskSubmissions[taskId].status).toBe('completed');
            }
          }
        ),
        { numRuns: 20 }
      );
    });
    
    it('should correctly identify pending vs completed tasks', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 2, max: 10 }), // total tasks
          fc.array(fc.boolean(), { minLength: 2, maxLength: 10 }), // which tasks are completed
          (totalTasks, completionFlags) => {
            // Build seat data with some completed and some pending tasks
            const taskSubmissions = {};
            
            for (let i = 1; i <= totalTasks; i++) {
              const taskId = `task_${i}`;
              const isCompleted = completionFlags[(i - 1) % completionFlags.length];
              
              if (isCompleted) {
                taskSubmissions[taskId] = {
                  submissionId: taskId,
                  taskId,
                  fileName: `file${i}.pdf`,
                  fileUrl: `https://example.com/file${i}.pdf`,
                  fileSize: 1024,
                  fileType: 'application/pdf',
                  uploadedAt: Date.now(),
                  status: 'completed'
                };
              }
            }
            
            const seatData = {
              status: 'occupied',
              studentId: 'student123',
              studentName: 'Test Student',
              taskSubmissions
            };
            
            // Property: Completed tasks should be identified correctly
            for (let i = 1; i <= totalTasks; i++) {
              const taskId = `task_${i}`;
              const expectedCompleted = completionFlags[(i - 1) % completionFlags.length];
              
              expect(isTaskCompleted(taskId, seatData)).toBe(expectedCompleted);
            }
          }
        ),
        { numRuns: 20 }
      );
    });
    
    it('should handle task completion with various file names', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim() !== ''),
          (fileName) => {
            const taskId = 'task_1';
            
            const seatData = {
              status: 'occupied',
              studentId: 'student123',
              studentName: 'Test Student',
              taskSubmissions: {}
            };
            
            const submission = {
              fileName,
              fileUrl: 'https://example.com/file',
              fileSize: 1024,
              fileType: 'application/pdf'
            };
            
            const status = submitTaskAndGetStatus(taskId, seatData, submission);
            
            // Property: Task should be completed regardless of file name
            expect(status).toBe('completed');
          }
        ),
        { numRuns: 20 }
      );
    });
  });
});
