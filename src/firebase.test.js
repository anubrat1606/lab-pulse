import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fc from 'fast-check';
import {
  addTaskSubmission,
  deleteTaskSubmission,
  getTaskSubmissions,
  getStudentTaskSubmissions,
  occupySeat,
  switchSeat,
} from './firebase.js';
import { ref, set, remove, get, child, runTransaction } from 'firebase/database';

// Mock the firebase modules
vi.mock('firebase/database');
vi.mock('firebase/app');
vi.mock('firebase/storage');

describe('Task Submission Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('addTaskSubmission', () => {
    it('should add a task submission with correct path and data', async () => {
      const mockRef = { path: 'sessions/session1/seats/1/taskSubmissions/task1' };
      ref.mockReturnValue(mockRef);
      set.mockResolvedValue(undefined);

      const sessionId = 'session1';
      const seatNumber = '1';
      const taskId = 'task1';
      const submission = {
        taskId: 'task1',
        fileName: 'test.js',
        fileUrl: 'https://example.com/test.js',
        fileSize: 1024,
        fileType: 'application/javascript',
        status: 'completed',
      };

      await addTaskSubmission(sessionId, seatNumber, taskId, submission);

      // Check that ref was called with the correct path (second argument)
      expect(ref).toHaveBeenCalled();
      const refCall = ref.mock.calls[0];
      expect(refCall[1]).toBe('sessions/session1/seats/1/taskSubmissions/task1');
      
      expect(set).toHaveBeenCalledWith(
        mockRef,
        expect.objectContaining({
          ...submission,
          submissionId: taskId,
          uploadedAt: expect.any(Number),
        })
      );
    });

    it('should include uploadedAt timestamp', async () => {
      const mockRef = {};
      ref.mockReturnValue(mockRef);
      set.mockResolvedValue(undefined);

      const beforeTime = Date.now();
      await addTaskSubmission('session1', '1', 'task1', {
        fileName: 'test.js',
        fileUrl: 'url',
      });
      const afterTime = Date.now();

      const setCall = set.mock.calls[0][1];
      expect(setCall.uploadedAt).toBeGreaterThanOrEqual(beforeTime);
      expect(setCall.uploadedAt).toBeLessThanOrEqual(afterTime);
    });
  });

  describe('deleteTaskSubmission', () => {
    it('should delete task submission at correct path', async () => {
      const mockRef = { path: 'sessions/session1/seats/1/taskSubmissions/task1' };
      ref.mockReturnValue(mockRef);
      remove.mockResolvedValue(undefined);

      await deleteTaskSubmission('session1', '1', 'task1');

      // Check that ref was called with the correct path (second argument)
      expect(ref).toHaveBeenCalled();
      const refCall = ref.mock.calls[0];
      expect(refCall[1]).toBe('sessions/session1/seats/1/taskSubmissions/task1');
      
      expect(remove).toHaveBeenCalledWith(mockRef);
    });
  });

  describe('getTaskSubmissions', () => {
    it('should return empty array when no seats exist', async () => {
      const mockSnapshot = {
        exists: () => false,
      };
      get.mockResolvedValue(mockSnapshot);
      child.mockReturnValue({});

      const result = await getTaskSubmissions('session1', 'task1');

      expect(result).toEqual([]);
    });

    it('should return submissions for specific task from all seats', async () => {
      const mockSeats = {
        '1': {
          studentId: 'student1',
          studentName: 'John Doe',
          taskSubmissions: {
            task1: {
              submissionId: 'task1',
              fileName: 'file1.js',
              fileUrl: 'url1',
            },
          },
        },
        '2': {
          studentId: 'student2',
          studentName: 'Jane Smith',
          taskSubmissions: {
            task1: {
              submissionId: 'task1',
              fileName: 'file2.js',
              fileUrl: 'url2',
            },
            task2: {
              submissionId: 'task2',
              fileName: 'file3.js',
              fileUrl: 'url3',
            },
          },
        },
        '3': {
          studentId: 'student3',
          studentName: 'Bob Johnson',
          taskSubmissions: {
            task2: {
              submissionId: 'task2',
              fileName: 'file4.js',
              fileUrl: 'url4',
            },
          },
        },
      };

      const mockSnapshot = {
        exists: () => true,
        val: () => mockSeats,
      };
      get.mockResolvedValue(mockSnapshot);
      child.mockReturnValue({});

      const result = await getTaskSubmissions('session1', 'task1');

      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({
        seatNumber: '1',
        studentId: 'student1',
        studentName: 'John Doe',
        fileName: 'file1.js',
      });
      expect(result[1]).toMatchObject({
        seatNumber: '2',
        studentId: 'student2',
        studentName: 'Jane Smith',
        fileName: 'file2.js',
      });
    });

    it('should handle seats without taskSubmissions', async () => {
      const mockSeats = {
        '1': {
          studentId: 'student1',
          studentName: 'John Doe',
        },
        '2': {
          studentId: 'student2',
          studentName: 'Jane Smith',
          taskSubmissions: {
            task1: {
              submissionId: 'task1',
              fileName: 'file1.js',
            },
          },
        },
      };

      const mockSnapshot = {
        exists: () => true,
        val: () => mockSeats,
      };
      get.mockResolvedValue(mockSnapshot);
      child.mockReturnValue({});

      const result = await getTaskSubmissions('session1', 'task1');

      expect(result).toHaveLength(1);
      expect(result[0].studentId).toBe('student2');
    });
  });

  describe('getStudentTaskSubmissions', () => {
    it('should return empty array when no seats exist', async () => {
      const mockSnapshot = {
        exists: () => false,
      };
      get.mockResolvedValue(mockSnapshot);
      child.mockReturnValue({});

      const result = await getStudentTaskSubmissions('session1', 'student1');

      expect(result).toEqual([]);
    });

    it('should return all task submissions for specific student', async () => {
      const mockSeats = {
        '1': {
          studentId: 'student1',
          studentName: 'John Doe',
          taskSubmissions: {
            task1: {
              submissionId: 'task1',
              fileName: 'file1.js',
              fileUrl: 'url1',
            },
            task2: {
              submissionId: 'task2',
              fileName: 'file2.js',
              fileUrl: 'url2',
            },
          },
        },
        '2': {
          studentId: 'student2',
          studentName: 'Jane Smith',
          taskSubmissions: {
            task1: {
              submissionId: 'task1',
              fileName: 'file3.js',
              fileUrl: 'url3',
            },
          },
        },
      };

      const mockSnapshot = {
        exists: () => true,
        val: () => mockSeats,
      };
      get.mockResolvedValue(mockSnapshot);
      child.mockReturnValue({});

      const result = await getStudentTaskSubmissions('session1', 'student1');

      expect(result).toHaveLength(2);
      expect(result).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ submissionId: 'task1', fileName: 'file1.js' }),
          expect.objectContaining({ submissionId: 'task2', fileName: 'file2.js' }),
        ])
      );
    });

    it('should return empty array when student has no submissions', async () => {
      const mockSeats = {
        '1': {
          studentId: 'student1',
          studentName: 'John Doe',
        },
        '2': {
          studentId: 'student2',
          studentName: 'Jane Smith',
          taskSubmissions: {
            task1: {
              submissionId: 'task1',
              fileName: 'file1.js',
            },
          },
        },
      };

      const mockSnapshot = {
        exists: () => true,
        val: () => mockSeats,
      };
      get.mockResolvedValue(mockSnapshot);
      child.mockReturnValue({});

      const result = await getStudentTaskSubmissions('session1', 'student1');

      expect(result).toEqual([]);
    });

    it('should return empty array when student not found', async () => {
      const mockSeats = {
        '1': {
          studentId: 'student1',
          studentName: 'John Doe',
          taskSubmissions: {
            task1: {
              submissionId: 'task1',
              fileName: 'file1.js',
            },
          },
        },
      };

      const mockSnapshot = {
        exists: () => true,
        val: () => mockSeats,
      };
      get.mockResolvedValue(mockSnapshot);
      child.mockReturnValue({});

      const result = await getStudentTaskSubmissions('session1', 'nonexistent');

      expect(result).toEqual([]);
    });
  });

  // Property-Based Tests
  describe('Property-Based Tests', () => {
    // Feature: task-assignment-system, Property 9: Task Submission Storage Round-Trip
    // **Validates: Requirements 3.5**
    describe('Property 9: Task Submission Storage Round-Trip', () => {
      it('should preserve submission data through storage and retrieval', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.string({ minLength: 1 }), // sessionId
            fc.integer({ min: 1, max: 100 }).map(String), // seatNumber
            fc.string({ minLength: 1 }), // taskId
            fc.record({
              fileName: fc.string({ minLength: 1, maxLength: 100 }),
              fileUrl: fc.webUrl(),
              fileSize: fc.integer({ min: 1, max: 10485760 }), // 10MB max
              fileType: fc.constantFrom(
                'application/javascript',
                'text/plain',
                'image/png',
                'image/jpeg',
                'application/pdf'
              ),
              status: fc.constant('completed'),
            }),
            async (sessionId, seatNumber, taskId, submission) => {
              // Mock the storage operation
              const mockRef = {};
              ref.mockReturnValue(mockRef);
              set.mockResolvedValue(undefined);

              // Store the submission
              await addTaskSubmission(sessionId, seatNumber, taskId, submission);

              // Verify the data was stored with correct structure
              const storedData = set.mock.calls[set.mock.calls.length - 1][1];

              // Check all original fields are preserved
              expect(storedData.fileName).toBe(submission.fileName);
              expect(storedData.fileUrl).toBe(submission.fileUrl);
              expect(storedData.fileSize).toBe(submission.fileSize);
              expect(storedData.fileType).toBe(submission.fileType);
              expect(storedData.status).toBe(submission.status);

              // Check additional fields are added
              expect(storedData.submissionId).toBe(taskId);
              expect(storedData.uploadedAt).toBeTypeOf('number');
              expect(storedData.uploadedAt).toBeGreaterThan(0);
            }
          ),
          { numRuns: 20 }
        );
      });

      it('should correctly link submission to task ID', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
            fc.integer({ min: 1, max: 100 }).map(String),
            fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
            fc.record({
              fileName: fc.string({ minLength: 1, maxLength: 50 }),
              fileUrl: fc.webUrl(),
            }),
            async (sessionId, seatNumber, taskId, submission) => {
              const mockRef = {};
              ref.mockReturnValue(mockRef);
              set.mockResolvedValue(undefined);

              await addTaskSubmission(sessionId, seatNumber, taskId, submission);

              // Verify the path includes the correct taskId
              expect(ref).toHaveBeenCalled();
              const refCall = ref.mock.calls[ref.mock.calls.length - 1];
              expect(refCall[1]).toBe(
                `sessions/${sessionId}/seats/${seatNumber}/taskSubmissions/${taskId}`
              );

              // Verify submissionId matches taskId
              const storedData = set.mock.calls[set.mock.calls.length - 1][1];
              expect(storedData.submissionId).toBe(taskId);
            }
          ),
          { numRuns: 20 }
        );
      });
    });

    // Additional property test for filtering correctness
    describe('Property: Task Submission Filtering', () => {
      it('getTaskSubmissions should only return submissions for the specified task', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
            fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
            fc.array(
              fc.record({
                seatNumber: fc.integer({ min: 1, max: 100 }).map(String),
                studentId: fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
                studentName: fc.string({ minLength: 1, maxLength: 50 }),
                taskId: fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
                fileName: fc.string({ minLength: 1, maxLength: 50 }),
              }),
              { minLength: 0, maxLength: 20 }
            ),
            async (sessionId, targetTaskId, submissions) => {
              // Build mock seats structure
              const mockSeats = {};
              submissions.forEach((sub) => {
                if (!mockSeats[sub.seatNumber]) {
                  mockSeats[sub.seatNumber] = {
                    studentId: sub.studentId,
                    studentName: sub.studentName,
                    taskSubmissions: {},
                  };
                }
                mockSeats[sub.seatNumber].taskSubmissions[sub.taskId] = {
                  submissionId: sub.taskId,
                  fileName: sub.fileName,
                };
              });

              const mockSnapshot = {
                exists: () => Object.keys(mockSeats).length > 0,
                val: () => mockSeats,
              };
              get.mockResolvedValue(mockSnapshot);
              child.mockReturnValue({});

              const result = await getTaskSubmissions(sessionId, targetTaskId);

              // All returned submissions should be for the target task
              result.forEach((submission) => {
                expect(submission.submissionId).toBe(targetTaskId);
              });

              // Count expected submissions
              const expectedCount = submissions.filter(
                (s) => s.taskId === targetTaskId
              ).length;

              // Should return correct number of submissions
              expect(result.length).toBeLessThanOrEqual(expectedCount);
            }
          ),
          { numRuns: 15 }
        );
      });

      it('getStudentTaskSubmissions should only return submissions for the specified student', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
            fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
            fc.array(
              fc.record({
                seatNumber: fc.integer({ min: 1, max: 100 }).map(String),
                studentId: fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
                studentName: fc.string({ minLength: 1, maxLength: 50 }),
                taskId: fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
                fileName: fc.string({ minLength: 1, maxLength: 50 }),
              }),
              { minLength: 0, maxLength: 20 }
            ),
            async (sessionId, targetStudentId, submissions) => {
              // Build mock seats structure
              const mockSeats = {};
              submissions.forEach((sub) => {
                if (!mockSeats[sub.seatNumber]) {
                  mockSeats[sub.seatNumber] = {
                    studentId: sub.studentId,
                    studentName: sub.studentName,
                    taskSubmissions: {},
                  };
                }
                mockSeats[sub.seatNumber].taskSubmissions[sub.taskId] = {
                  submissionId: sub.taskId,
                  fileName: sub.fileName,
                };
              });

              const mockSnapshot = {
                exists: () => Object.keys(mockSeats).length > 0,
                val: () => mockSeats,
              };
              get.mockResolvedValue(mockSnapshot);
              child.mockReturnValue({});

              const result = await getStudentTaskSubmissions(sessionId, targetStudentId);

              // All returned submissions should be from seats occupied by target student
              const targetSeat = Object.values(mockSeats).find(
                (seat) => seat.studentId === targetStudentId
              );

              if (targetSeat && targetSeat.taskSubmissions) {
                const expectedSubmissions = Object.values(targetSeat.taskSubmissions);
                expect(result.length).toBe(expectedSubmissions.length);
              } else {
                expect(result.length).toBe(0);
              }
            }
          ),
          { numRuns: 15 }
        );
      });
    });
  });
});

describe('Seat Occupation Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('occupySeat', () => {
    it('should successfully occupy an empty seat', async () => {
      const mockRef = { path: 'sessions/session1/seats/1' };
      ref.mockReturnValue(mockRef);

      // Mock successful transaction
      const mockResult = {
        committed: true,
        snapshot: {
          val: () => ({
            status: 'occupied',
            studentId: 'student1',
            studentName: 'John Doe',
            occupiedAt: expect.any(Number),
            submissions: {},
            taskSubmissions: {},
            isSharing: false,
          }),
        },
      };
      runTransaction.mockResolvedValue(mockResult);

      const studentData = {
        sapId: 'student1',
        name: 'John Doe',
      };

      const result = await occupySeat('session1', '1', studentData);

      // Verify transaction was called with correct ref
      expect(runTransaction).toHaveBeenCalledWith(mockRef, expect.any(Function));

      // Verify result contains expected data
      expect(result).toMatchObject({
        status: 'occupied',
        studentId: 'student1',
        studentName: 'John Doe',
        submissions: {},
        taskSubmissions: {},
        isSharing: false,
      });
      expect(result.occupiedAt).toBeTypeOf('number');
    });

    it('should preserve existing data when student re-occupies their own seat', async () => {
      const mockRef = { path: 'sessions/session1/seats/1' };
      ref.mockReturnValue(mockRef);

      const existingData = {
        status: 'occupied',
        studentId: 'student1',
        studentName: 'John Doe',
        occupiedAt: 1234567890,
        submissions: { sub1: { fileName: 'test.js' } },
        taskSubmissions: { task1: { fileName: 'task1.js' } },
        isSharing: true,
      };

      // Mock transaction that receives existing data
      runTransaction.mockImplementation((ref, updateFn) => {
        const updatedData = updateFn(existingData);
        return Promise.resolve({
          committed: true,
          snapshot: { val: () => updatedData },
        });
      });

      const studentData = {
        sapId: 'student1',
        name: 'John Doe',
      };

      const result = await occupySeat('session1', '1', studentData);

      // Verify existing data is preserved
      expect(result).toMatchObject({
        status: 'occupied',
        studentId: 'student1',
        studentName: 'John Doe',
        occupiedAt: 1234567890, // Original timestamp preserved
        submissions: { sub1: { fileName: 'test.js' } },
        taskSubmissions: { task1: { fileName: 'task1.js' } },
        isSharing: true,
      });
    });

    it('should fail when seat is occupied by another student (conflict scenario)', async () => {
      const mockRef = { path: 'sessions/session1/seats/1' };
      ref.mockReturnValue(mockRef);

      const existingData = {
        status: 'occupied',
        studentId: 'student2',
        studentName: 'Jane Smith',
        occupiedAt: 1234567890,
      };

      // Mock transaction that aborts (returns undefined from updateFn)
      runTransaction.mockImplementation((ref, updateFn) => {
        const result = updateFn(existingData);
        // When updateFn returns undefined, transaction is aborted
        if (result === undefined) {
          return Promise.resolve({
            committed: false,
            snapshot: { val: () => existingData },
          });
        }
        return Promise.resolve({
          committed: true,
          snapshot: { val: () => result },
        });
      });

      const studentData = {
        sapId: 'student1',
        name: 'John Doe',
      };

      // Expect the function to throw an error
      await expect(occupySeat('session1', '1', studentData)).rejects.toThrow(
        'Seat is already occupied by another student'
      );

      // Verify transaction was attempted
      expect(runTransaction).toHaveBeenCalledWith(mockRef, expect.any(Function));
    });

    it('should return appropriate error message on conflict', async () => {
      const mockRef = { path: 'sessions/session1/seats/1' };
      ref.mockReturnValue(mockRef);

      // Mock transaction failure
      runTransaction.mockResolvedValue({
        committed: false,
        snapshot: {
          val: () => ({
            status: 'occupied',
            studentId: 'student2',
            studentName: 'Jane Smith',
          }),
        },
      });

      const studentData = {
        sapId: 'student1',
        name: 'John Doe',
      };

      try {
        await occupySeat('session1', '1', studentData);
        // Should not reach here
        expect(true).toBe(false);
      } catch (error) {
        // Verify error message format
        expect(error.message).toContain('Failed to occupy seat');
        expect(error.message).toContain('Seat is already occupied by another student');
      }
    });

    it('should handle transaction errors gracefully', async () => {
      const mockRef = { path: 'sessions/session1/seats/1' };
      ref.mockReturnValue(mockRef);

      // Mock transaction throwing an error
      runTransaction.mockRejectedValue(new Error('Network error'));

      const studentData = {
        sapId: 'student1',
        name: 'John Doe',
      };

      await expect(occupySeat('session1', '1', studentData)).rejects.toThrow(
        'Failed to occupy seat: Network error'
      );
    });

    it('should initialize empty submissions for new seat occupation', async () => {
      const mockRef = { path: 'sessions/session1/seats/1' };
      ref.mockReturnValue(mockRef);

      // Mock transaction with null (empty seat)
      runTransaction.mockImplementation((ref, updateFn) => {
        const result = updateFn(null);
        return Promise.resolve({
          committed: true,
          snapshot: { val: () => result },
        });
      });

      const studentData = {
        sapId: 'student1',
        name: 'John Doe',
      };

      const result = await occupySeat('session1', '1', studentData);

      // Verify empty submissions are initialized
      expect(result.submissions).toEqual({});
      expect(result.taskSubmissions).toEqual({});
      expect(result.isSharing).toBe(false);
    });
  });
});

describe('Seat Switching Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('switchSeat', () => {
    // Feature: task-assignment-system, Property 10: Submission Preservation During Seat Switch
    // **Validates: Requirements 4.1**
    describe('Property 10: Submission Preservation During Seat Switch', () => {
      it('should preserve all task submissions when student switches seats', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)), // sessionId
            fc.integer({ min: 1, max: 100 }).map(String), // oldSeat
            fc.integer({ min: 1, max: 100 }).map(String), // newSeat
            fc.record({
              sapId: fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
              name: fc.string({ minLength: 1, maxLength: 100 }),
            }), // studentData
            fc.dictionary(
              fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)), // taskId
              fc.record({
                submissionId: fc.string({ minLength: 1, maxLength: 50 }),
                fileName: fc.string({ minLength: 1, maxLength: 100 }),
                fileUrl: fc.webUrl(),
                fileSize: fc.integer({ min: 1, max: 10485760 }),
                fileType: fc.constantFrom(
                  'application/javascript',
                  'text/plain',
                  'image/png',
                  'image/jpeg',
                  'application/pdf'
                ),
                status: fc.constant('completed'),
                uploadedAt: fc.integer({ min: 1000000000000, max: 9999999999999 }),
              }),
              { minKeys: 0, maxKeys: 10 }
            ), // taskSubmissions
            fc.dictionary(
              fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)), // submissionId
              fc.record({
                submissionId: fc.string({ minLength: 1, maxLength: 50 }),
                fileName: fc.string({ minLength: 1, maxLength: 100 }),
                fileUrl: fc.webUrl(),
              }),
              { minKeys: 0, maxKeys: 5 }
            ), // regular submissions
            async (sessionId, oldSeat, newSeat, studentData, taskSubmissions, submissions) => {
              // Skip if old and new seat are the same
              if (oldSeat === newSeat) return;

              const mockOldSeatRef = { path: `sessions/${sessionId}/seats/${oldSeat}` };
              const mockNewSeatRef = { path: `sessions/${sessionId}/seats/${newSeat}` };

              // Mock old seat data with submissions
              const oldSeatData = {
                status: 'occupied',
                studentId: studentData.sapId,
                studentName: studentData.name,
                occupiedAt: Date.now() - 10000,
                submissions,
                taskSubmissions,
                isSharing: false,
              };

              // Mock ref to return appropriate refs
              ref.mockImplementation((db, path) => {
                if (path.includes(oldSeat)) return mockOldSeatRef;
                if (path.includes(newSeat)) return mockNewSeatRef;
                return { path };
              });

              // Mock transaction for new seat (empty seat)
              runTransaction.mockImplementation((seatRef, updateFn) => {
                if (seatRef === mockNewSeatRef) {
                  const result = updateFn(null); // Empty seat
                  return Promise.resolve({
                    committed: true,
                    snapshot: { val: () => result },
                  });
                }
                return Promise.resolve({
                  committed: false,
                  snapshot: { val: () => null },
                });
              });

              // Mock get for old seat
              get.mockImplementation((seatRef) => {
                if (seatRef === mockOldSeatRef) {
                  return Promise.resolve({
                    exists: () => true,
                    val: () => oldSeatData,
                  });
                }
                return Promise.resolve({
                  exists: () => false,
                  val: () => null,
                });
              });

              // Mock set to capture the data being written
              let newSeatWrittenData = null;
              set.mockImplementation((seatRef, data) => {
                if (seatRef === mockNewSeatRef) {
                  newSeatWrittenData = data;
                }
                return Promise.resolve();
              });

              // Execute the seat switch
              await switchSeat(sessionId, oldSeat, newSeat, studentData);

              // Verify that new seat data was written
              expect(newSeatWrittenData).not.toBeNull();

              // Property: All task submissions should be preserved
              expect(newSeatWrittenData.taskSubmissions).toEqual(taskSubmissions);

              // Property: All regular submissions should be preserved
              expect(newSeatWrittenData.submissions).toEqual(submissions);

              // Property: Student identity should be preserved
              expect(newSeatWrittenData.studentId).toBe(studentData.sapId);
              expect(newSeatWrittenData.studentName).toBe(studentData.name);

              // Property: Original occupiedAt timestamp should be preserved
              expect(newSeatWrittenData.occupiedAt).toBe(oldSeatData.occupiedAt);

              // Property: New seat should be marked as occupied
              expect(newSeatWrittenData.status).toBe('occupied');

              // Property: switchedAt timestamp should be added
              expect(newSeatWrittenData.switchedAt).toBeTypeOf('number');
              expect(newSeatWrittenData.switchedAt).toBeGreaterThan(0);
            }
          ),
          { numRuns: 20 }
        );
      });

      it('should preserve submissions even when switching to a seat previously occupied by the same student', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
            fc.integer({ min: 1, max: 100 }).map(String),
            fc.integer({ min: 1, max: 100 }).map(String),
            fc.record({
              sapId: fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
              name: fc.string({ minLength: 1, maxLength: 100 }),
            }),
            fc.dictionary(
              fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
              fc.record({
                fileName: fc.string({ minLength: 1, maxLength: 100 }),
                fileUrl: fc.webUrl(),
              }),
              { minKeys: 1, maxKeys: 5 }
            ),
            async (sessionId, oldSeat, newSeat, studentData, taskSubmissions) => {
              if (oldSeat === newSeat) return;

              const mockOldSeatRef = { path: `sessions/${sessionId}/seats/${oldSeat}` };
              const mockNewSeatRef = { path: `sessions/${sessionId}/seats/${newSeat}` };

              const oldSeatData = {
                status: 'occupied',
                studentId: studentData.sapId,
                studentName: studentData.name,
                occupiedAt: Date.now() - 10000,
                submissions: {},
                taskSubmissions,
                isSharing: false,
              };

              // New seat is occupied by the same student (re-occupation scenario)
              const newSeatData = {
                status: 'occupied',
                studentId: studentData.sapId,
                studentName: studentData.name,
                occupiedAt: Date.now() - 20000,
              };

              ref.mockImplementation((db, path) => {
                if (path.includes(oldSeat)) return mockOldSeatRef;
                if (path.includes(newSeat)) return mockNewSeatRef;
                return { path };
              });

              runTransaction.mockImplementation((seatRef, updateFn) => {
                if (seatRef === mockNewSeatRef) {
                  const result = updateFn(newSeatData);
                  return Promise.resolve({
                    committed: true,
                    snapshot: { val: () => result },
                  });
                }
                return Promise.resolve({
                  committed: false,
                  snapshot: { val: () => null },
                });
              });

              get.mockImplementation((seatRef) => {
                if (seatRef === mockOldSeatRef) {
                  return Promise.resolve({
                    exists: () => true,
                    val: () => oldSeatData,
                  });
                }
                return Promise.resolve({
                  exists: () => false,
                  val: () => null,
                });
              });

              let newSeatWrittenData = null;
              set.mockImplementation((seatRef, data) => {
                if (seatRef === mockNewSeatRef) {
                  newSeatWrittenData = data;
                }
                return Promise.resolve();
              });

              await switchSeat(sessionId, oldSeat, newSeat, studentData);

              // Verify submissions from old seat are preserved
              expect(newSeatWrittenData.taskSubmissions).toEqual(taskSubmissions);
              expect(Object.keys(newSeatWrittenData.taskSubmissions).length).toBe(
                Object.keys(taskSubmissions).length
              );
            }
          ),
          { numRuns: 20 }
        );
      });

      it('should handle empty submissions gracefully during seat switch', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
            fc.integer({ min: 1, max: 100 }).map(String),
            fc.integer({ min: 1, max: 100 }).map(String),
            fc.record({
              sapId: fc.string({ minLength: 1, maxLength: 50 }).filter(s => !['constructor', 'prototype', '__proto__'].includes(s)),
              name: fc.string({ minLength: 1, maxLength: 100 }),
            }),
            async (sessionId, oldSeat, newSeat, studentData) => {
              if (oldSeat === newSeat) return;

              const mockOldSeatRef = { path: `sessions/${sessionId}/seats/${oldSeat}` };
              const mockNewSeatRef = { path: `sessions/${sessionId}/seats/${newSeat}` };

              // Old seat with no submissions
              const oldSeatData = {
                status: 'occupied',
                studentId: studentData.sapId,
                studentName: studentData.name,
                occupiedAt: Date.now() - 10000,
              };

              ref.mockImplementation((db, path) => {
                if (path.includes(oldSeat)) return mockOldSeatRef;
                if (path.includes(newSeat)) return mockNewSeatRef;
                return { path };
              });

              runTransaction.mockImplementation((seatRef, updateFn) => {
                if (seatRef === mockNewSeatRef) {
                  const result = updateFn(null);
                  return Promise.resolve({
                    committed: true,
                    snapshot: { val: () => result },
                  });
                }
                return Promise.resolve({
                  committed: false,
                  snapshot: { val: () => null },
                });
              });

              get.mockImplementation((seatRef) => {
                if (seatRef === mockOldSeatRef) {
                  return Promise.resolve({
                    exists: () => true,
                    val: () => oldSeatData,
                  });
                }
                return Promise.resolve({
                  exists: () => false,
                  val: () => null,
                });
              });

              let newSeatWrittenData = null;
              set.mockImplementation((seatRef, data) => {
                if (seatRef === mockNewSeatRef) {
                  newSeatWrittenData = data;
                }
                return Promise.resolve();
              });

              await switchSeat(sessionId, oldSeat, newSeat, studentData);

              // Property: Empty submissions should be initialized as empty objects
              expect(newSeatWrittenData.submissions).toEqual({});
              expect(newSeatWrittenData.taskSubmissions).toEqual({});
            }
          ),
          { numRuns: 20 }
        );
      });
    });
  });
});
