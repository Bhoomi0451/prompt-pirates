const problemsPart2 = [
  // 17. Queue - Easy
  {
    title: 'Number of Recent Calls',
    slug: 'number-of-recent-calls',
    difficulty: 'Easy',
    topic: 'Queue',
    functionName: 'recentCounter',
    description:
      'Given a sorted array of ping timestamps `pings` (in milliseconds), for each timestamp `t`, return how many pings occurred in the inclusive range `[t - 3000, t]` using a queue/sliding window approach.',
    constraints: ['1 <= pings.length <= 10^4', '1 <= pings[i] <= 10^9', 'pings is strictly increasing.'],
    examples: [
      {
        input: 'pings = [1, 100, 3001, 3002]',
        output: '[1, 2, 3, 3]',
        explanation: 'At t=3002, ping at t=1 is outside [2, 3002], leaving 3 pings.',
      },
    ],
    visibleTestCases: [
      { input: '[[1,100,3001,3002]]', expectedOutput: '[1,2,3,3]', displayInput: 'pings = [1,100,3001,3002]' },
      { input: '[[10,20,30]]', expectedOutput: '[1,2,3]', displayInput: 'pings = [10,20,30]' },
    ],
    hiddenTestCases: [
      { input: '[[1,4000,8000]]', expectedOutput: '[1,1,1]' },
      { input: '[[100,3100,3101]]', expectedOutput: '[1,2,2]' },
    ],
    starterCode: {
      javascript: 'function recentCounter(pings) {\n  // Write your solution here\n  \n}',
      python: 'def recentCounter(pings):\n    # Write your solution here\n    pass',
      cpp: 'vector<int> recentCounter(vector<int>& pings) {\n    // Write your solution here\n}',
      java: 'public int[] recentCounter(int[] pings) {\n    // Write your solution here\n}',
    },
    tags: ['Queue', 'Sliding Window'],
  },
  // 18. Linked Lists - Easy
  {
    title: 'Reverse Linked List',
    slug: 'reverse-linked-list',
    difficulty: 'Easy',
    topic: 'Linked Lists',
    functionName: 'reverseList',
    description:
      'Given an array `head` representing the node values of a singly linked list from head to tail, reverse the list and return the reversed values as an array.',
    constraints: ['0 <= head.length <= 5000', '-5000 <= head[i] <= 5000'],
    examples: [
      {
        input: 'head = [1, 2, 3, 4, 5]',
        output: '[5, 4, 3, 2, 1]',
        explanation: 'Reversing the linked list flips the order of all nodes.',
      },
    ],
    visibleTestCases: [
      { input: '[[1,2,3,4,5]]', expectedOutput: '[5,4,3,2,1]', displayInput: 'head = [1,2,3,4,5]' },
      { input: '[[1,2]]', expectedOutput: '[2,1]', displayInput: 'head = [1,2]' },
    ],
    hiddenTestCases: [
      { input: '[[]]', expectedOutput: '[]' },
      { input: '[[10]]', expectedOutput: '[10]' },
    ],
    starterCode: {
      javascript: 'function reverseList(head) {\n  // Write your solution here\n  \n}',
      python: 'def reverseList(head):\n    # Write your solution here\n    pass',
      cpp: 'vector<int> reverseList(vector<int>& head) {\n    // Write your solution here\n}',
      java: 'public int[] reverseList(int[] head) {\n    // Write your solution here\n}',
    },
    tags: ['Linked List', 'Recursion'],
  },
  // 19. Linked Lists - Easy
  {
    title: 'Merge Two Sorted Lists',
    slug: 'merge-two-sorted-lists',
    difficulty: 'Easy',
    topic: 'Linked Lists',
    functionName: 'mergeTwoLists',
    description:
      'You are given two sorted lists `list1` and `list2` represented as arrays of node values. Merge the two lists into one sorted list and return the resulting array.',
    constraints: ['0 <= list1.length, list2.length <= 50', '-100 <= val <= 100', 'Both lists are sorted in non-decreasing order.'],
    examples: [
      {
        input: 'list1 = [1, 2, 4], list2 = [1, 3, 4]',
        output: '[1, 1, 2, 3, 4, 4]',
        explanation: 'Merged in non-decreasing order.',
      },
    ],
    visibleTestCases: [
      { input: '[[1,2,4],[1,3,4]]', expectedOutput: '[1,1,2,3,4,4]', displayInput: 'list1 = [1,2,4], list2 = [1,3,4]' },
      { input: '[[],[]]', expectedOutput: '[]', displayInput: 'list1 = [], list2 = []' },
    ],
    hiddenTestCases: [
      { input: '[[],[0]]', expectedOutput: '[0]' },
      { input: '[[-3,1,5],[-2,2,6]]', expectedOutput: '[-3,-2,1,2,5,6]' },
    ],
    starterCode: {
      javascript: 'function mergeTwoLists(list1, list2) {\n  // Write your solution here\n  \n}',
      python: 'def mergeTwoLists(list1, list2):\n    # Write your solution here\n    pass',
      cpp: 'vector<int> mergeTwoLists(vector<int>& list1, vector<int>& list2) {\n    // Write your solution here\n}',
      java: 'public int[] mergeTwoLists(int[] list1, int[] list2) {\n    // Write your solution here\n}',
    },
    tags: ['Linked List', 'Two Pointers'],
  },
  // 20. Linked Lists - Medium
  {
    title: 'Remove Nth Node From End of List',
    slug: 'remove-nth-node-from-end-of-list',
    difficulty: 'Medium',
    topic: 'Linked Lists',
    functionName: 'removeNthFromEnd',
    description:
      'Given an array `head` representing a singly linked list, remove the `n`th node from the end of the list and return the updated list.',
    constraints: ['1 <= head.length <= 30', '1 <= n <= head.length'],
    examples: [
      {
        input: 'head = [1, 2, 3, 4, 5], n = 2',
        output: '[1, 2, 3, 5]',
        explanation: 'The 2nd node from the end is 4.',
      },
    ],
    visibleTestCases: [
      { input: '[[1,2,3,4,5],2]', expectedOutput: '[1,2,3,5]', displayInput: 'head = [1,2,3,4,5], n = 2' },
      { input: '[[1],1]', expectedOutput: '[]', displayInput: 'head = [1], n = 1' },
    ],
    hiddenTestCases: [
      { input: '[[1,2],1]', expectedOutput: '[1]' },
      { input: '[[1,2],2]', expectedOutput: '[2]' },
    ],
    starterCode: {
      javascript: 'function removeNthFromEnd(head, n) {\n  // Write your solution here\n  \n}',
      python: 'def removeNthFromEnd(head, n):\n    # Write your solution here\n    pass',
      cpp: 'vector<int> removeNthFromEnd(vector<int>& head, int n) {\n    // Write your solution here\n}',
      java: 'public int[] removeNthFromEnd(int[] head, int n) {\n    // Write your solution here\n}',
    },
    tags: ['Linked List', 'Two Pointers'],
  },
  // 21. Trees - Easy
  {
    title: 'Maximum Depth of Binary Tree',
    slug: 'maximum-depth-of-binary-tree',
    difficulty: 'Easy',
    topic: 'Trees',
    functionName: 'maxDepth',
    description:
      'Given a binary tree represented in level-order array `root` (where `null` indicates an absent node), return its maximum depth.\n\nA binary tree\'s maximum depth is the number of nodes along the longest path from the root node down to the farthest leaf node.',
    constraints: ['0 <= root.length <= 10^4', '-100 <= root[i] <= 100'],
    examples: [
      {
        input: 'root = [3, 9, 20, null, null, 15, 7]',
        output: '3',
        explanation: 'The longest path has 3 nodes (3 -> 20 -> 15 or 7).',
      },
    ],
    visibleTestCases: [
      { input: '[[3,9,20,null,null,15,7]]', expectedOutput: '3', displayInput: 'root = [3,9,20,null,null,15,7]' },
      { input: '[[1,null,2]]', expectedOutput: '2', displayInput: 'root = [1,null,2]' },
    ],
    hiddenTestCases: [
      { input: '[[]]', expectedOutput: '0' },
      { input: '[[1]]', expectedOutput: '1' },
    ],
    starterCode: {
      javascript: 'function maxDepth(root) {\n  // Write your solution here\n  \n}',
      python: 'def maxDepth(root):\n    # Write your solution here\n    pass',
      cpp: 'int maxDepth(vector<int>& root) {\n    // Write your solution here\n}',
      java: 'public int maxDepth(Integer[] root) {\n    // Write your solution here\n}',
    },
    tags: ['Tree', 'DFS', 'BFS'],
  },
  // 22. Trees - Medium
  {
    title: 'Validate Binary Search Tree',
    slug: 'validate-binary-search-tree',
    difficulty: 'Medium',
    topic: 'Trees',
    functionName: 'isValidBST',
    description:
      'Given a binary tree in level-order array representation `root` (with `null` for missing children), determine if it is a valid binary search tree (BST).',
    constraints: ['1 <= root.length <= 10^4', '-2^31 <= val <= 2^31 - 1'],
    examples: [
      {
        input: 'root = [2, 1, 3]',
        output: 'true',
        explanation: 'Left child 1 < 2 and right child 3 > 2.',
      },
    ],
    visibleTestCases: [
      { input: '[[2,1,3]]', expectedOutput: 'true', displayInput: 'root = [2,1,3]' },
      { input: '[[5,1,4,null,null,3,6]]', expectedOutput: 'false', displayInput: 'root = [5,1,4,null,null,3,6]' },
    ],
    hiddenTestCases: [
      { input: '[[1]]', expectedOutput: 'true' },
      { input: '[[5,4,6,null,null,3,7]]', expectedOutput: 'false' },
    ],
    starterCode: {
      javascript: 'function isValidBST(root) {\n  // Write your solution here\n  \n}',
      python: 'def isValidBST(root):\n    # Write your solution here\n    pass',
      cpp: 'bool isValidBST(vector<int>& root) {\n    // Write your solution here\n}',
      java: 'public boolean isValidBST(Integer[] root) {\n    // Write your solution here\n}',
    },
    tags: ['Tree', 'BST', 'DFS'],
  },
  // 23. Graphs - Medium
  {
    title: 'Number of Islands',
    slug: 'number-of-islands',
    difficulty: 'Medium',
    topic: 'Graphs',
    functionName: 'numIslands',
    description:
      'Given an `m x n` 2D binary grid `grid` which represents a map of `"1"`s (land) and `"0"`s (water), return the number of islands.\n\nAn island is surrounded by water and is formed by connecting adjacent lands horizontally or vertically.',
    constraints: ['1 <= m, n <= 300', 'grid[i][j] is "0" or "1".'],
    examples: [
      {
        input: 'grid = [["1","1","0","0","0"],["1","1","0","0","0"],["0","0","1","0","0"],["0","0","0","1","1"]]',
        output: '3',
        explanation: 'There are 3 distinct connected components of "1"s.',
      },
    ],
    visibleTestCases: [
      {
        input: '[[["1","1","1","1","0"],["1","1","0","1","0"],["1","1","0","0","0"],["0","0","0","0","0"]]]',
        expectedOutput: '1',
        displayInput: '4x5 grid with 1 island',
      },
      {
        input: '[[["1","1","0","0","0"],["1","1","0","0","0"],["0","0","1","0","0"],["0","0","0","1","1"]]]',
        expectedOutput: '3',
        displayInput: '4x5 grid with 3 islands',
      },
    ],
    hiddenTestCases: [
      { input: '[[["0","0"],["0","0"]]]', expectedOutput: '0' },
      { input: '[[["1"]]]', expectedOutput: '1' },
    ],
    starterCode: {
      javascript: 'function numIslands(grid) {\n  // Write your solution here\n  \n}',
      python: 'def numIslands(grid):\n    # Write your solution here\n    pass',
      cpp: 'int numIslands(vector<vector<string>>& grid) {\n    // Write your solution here\n}',
      java: 'public int numIslands(String[][] grid) {\n    // Write your solution here\n}',
    },
    tags: ['Graph', 'DFS', 'BFS', 'Matrix'],
  },
  // 24. Graphs - Medium
  {
    title: 'Course Schedule',
    slug: 'course-schedule',
    difficulty: 'Medium',
    topic: 'Graphs',
    functionName: 'canFinish',
    description:
      'There are a total of `numCourses` courses you have to take, labeled from `0` to `numCourses - 1`. You are given an array `prerequisites` where `prerequisites[i] = [ai, bi]` indicates that you must take course `bi` first if you want to take course `ai`.\n\nReturn `true` if you can finish all courses. Otherwise, return `false`.',
    constraints: ['1 <= numCourses <= 2000', '0 <= prerequisites.length <= 5000'],
    examples: [
      {
        input: 'numCourses = 2, prerequisites = [[1, 0]]',
        output: 'true',
        explanation: 'Take course 0 then course 1.',
      },
    ],
    visibleTestCases: [
      { input: '[2,[[1,0]]]', expectedOutput: 'true', displayInput: 'numCourses = 2, prerequisites = [[1,0]]' },
      { input: '[2,[[1,0],[0,1]]]', expectedOutput: 'false', displayInput: 'numCourses = 2, prerequisites = [[1,0],[0,1]]' },
    ],
    hiddenTestCases: [
      { input: '[4,[[1,0],[2,1],[3,2]]]', expectedOutput: 'true' },
      { input: '[3,[[0,1],[1,2],[2,0]]]', expectedOutput: 'false' },
    ],
    starterCode: {
      javascript: 'function canFinish(numCourses, prerequisites) {\n  // Write your solution here\n  \n}',
      python: 'def canFinish(numCourses, prerequisites):\n    # Write your solution here\n    pass',
      cpp: 'bool canFinish(int numCourses, vector<vector<int>>& prerequisites) {\n    // Write your solution here\n}',
      java: 'public boolean canFinish(int numCourses, int[][] prerequisites) {\n    // Write your solution here\n}',
    },
    tags: ['Graph', 'Topological Sort', 'Cycle Detection'],
  },
  // 25. Dynamic Programming - Easy
  {
    title: 'Climbing Stairs',
    slug: 'climbing-stairs',
    difficulty: 'Easy',
    topic: 'Dynamic Programming',
    functionName: 'climbStairs',
    description:
      'You are climbing a staircase. It takes `n` steps to reach the top.\n\nEach time you can either climb `1` or `2` steps. In how many distinct ways can you climb to the top?',
    constraints: ['1 <= n <= 45'],
    examples: [
      {
        input: 'n = 3',
        output: '3',
        explanation: '1+1+1, 1+2, and 2+1.',
      },
    ],
    visibleTestCases: [
      { input: '[2]', expectedOutput: '2', displayInput: 'n = 2' },
      { input: '[3]', expectedOutput: '3', displayInput: 'n = 3' },
    ],
    hiddenTestCases: [
      { input: '[1]', expectedOutput: '1' },
      { input: '[5]', expectedOutput: '8' },
      { input: '[10]', expectedOutput: '89' },
    ],
    starterCode: {
      javascript: 'function climbStairs(n) {\n  // Write your solution here\n  \n}',
      python: 'def climbStairs(n):\n    # Write your solution here\n    pass',
      cpp: 'int climbStairs(int n) {\n    // Write your solution here\n}',
      java: 'public int climbStairs(int n) {\n    // Write your solution here\n}',
    },
    tags: ['Dynamic Programming', 'Fibonacci'],
  },
  // 26. Dynamic Programming - Medium
  {
    title: 'Coin Change',
    slug: 'coin-change',
    difficulty: 'Medium',
    topic: 'Dynamic Programming',
    functionName: 'coinChange',
    description:
      'You are given an integer array `coins` representing coins of different denominations and an integer `amount` representing a total amount of money.\n\nReturn the fewest number of coins that you need to make up that amount. If that amount of money cannot be made up by any combination of the coins, return `-1`.',
    constraints: ['1 <= coins.length <= 12', '1 <= coins[i] <= 2^31 - 1', '0 <= amount <= 10^4'],
    examples: [
      {
        input: 'coins = [1, 2, 5], amount = 11',
        output: '3',
        explanation: '11 = 5 + 5 + 1.',
      },
    ],
    visibleTestCases: [
      { input: '[[1,2,5],11]', expectedOutput: '3', displayInput: 'coins = [1,2,5], amount = 11' },
      { input: '[[2],3]', expectedOutput: '-1', displayInput: 'coins = [2], amount = 3' },
    ],
    hiddenTestCases: [
      { input: '[[1],0]', expectedOutput: '0' },
      { input: '[[1,3,4],6]', expectedOutput: '2' },
    ],
    starterCode: {
      javascript: 'function coinChange(coins, amount) {\n  // Write your solution here\n  \n}',
      python: 'def coinChange(coins, amount):\n    # Write your solution here\n    pass',
      cpp: 'int coinChange(vector<int>& coins, int amount) {\n    // Write your solution here\n}',
      java: 'public int coinChange(int[] coins, int amount) {\n    // Write your solution here\n}',
    },
    tags: ['Dynamic Programming', 'BFS'],
  },
  // 27. Dynamic Programming - Hard
  {
    title: 'Edit Distance',
    slug: 'edit-distance',
    difficulty: 'Hard',
    topic: 'Dynamic Programming',
    functionName: 'minDistance',
    description:
      'Given two strings `word1` and `word2`, return the minimum number of operations required to convert `word1` to `word2`.\n\nYou have the following three operations permitted on a word:\n- Insert a character\n- Delete a character\n- Replace a character',
    constraints: ['0 <= word1.length, word2.length <= 500', 'word1 and word2 consist of lowercase English letters.'],
    examples: [
      {
        input: 'word1 = "horse", word2 = "ros"',
        output: '3',
        explanation: 'horse -> rorse -> rose -> ros.',
      },
    ],
    visibleTestCases: [
      { input: '["horse","ros"]', expectedOutput: '3', displayInput: 'word1 = "horse", word2 = "ros"' },
      { input: '["intention","execution"]', expectedOutput: '5', displayInput: 'word1 = "intention", word2 = "execution"' },
    ],
    hiddenTestCases: [
      { input: '["","a"]', expectedOutput: '1' },
      { input: '["abc","abc"]', expectedOutput: '0' },
    ],
    starterCode: {
      javascript: 'function minDistance(word1, word2) {\n  // Write your solution here\n  \n}',
      python: 'def minDistance(word1, word2):\n    # Write your solution here\n    pass',
      cpp: 'int minDistance(string word1, string word2) {\n    // Write your solution here\n}',
      java: 'public int minDistance(String word1, String word2) {\n    // Write your solution here\n}',
    },
    tags: ['Dynamic Programming', 'String'],
  },
  // 28. Greedy - Medium
  {
    title: 'Jump Game',
    slug: 'jump-game',
    difficulty: 'Medium',
    topic: 'Greedy',
    functionName: 'canJump',
    description:
      'You are given an integer array `nums`. You are initially positioned at the array\'s first index, and each element in the array represents your maximum jump length at that position.\n\nReturn `true` if you can reach the last index, or `false` otherwise.',
    constraints: ['1 <= nums.length <= 10^4', '0 <= nums[i] <= 10^5'],
    examples: [
      {
        input: 'nums = [2, 3, 1, 1, 4]',
        output: 'true',
        explanation: 'Jump 1 step from index 0 to 1, then 3 steps to the last index.',
      },
    ],
    visibleTestCases: [
      { input: '[[2,3,1,1,4]]', expectedOutput: 'true', displayInput: 'nums = [2,3,1,1,4]' },
      { input: '[[3,2,1,0,4]]', expectedOutput: 'false', displayInput: 'nums = [3,2,1,0,4]' },
    ],
    hiddenTestCases: [
      { input: '[[0]]', expectedOutput: 'true' },
      { input: '[[2,0,0]]', expectedOutput: 'true' },
    ],
    starterCode: {
      javascript: 'function canJump(nums) {\n  // Write your solution here\n  \n}',
      python: 'def canJump(nums):\n    # Write your solution here\n    pass',
      cpp: 'bool canJump(vector<int>& nums) {\n    // Write your solution here\n}',
      java: 'public boolean canJump(int[] nums) {\n    // Write your solution here\n}',
    },
    tags: ['Greedy', 'Array'],
  },
  // 29. Greedy - Medium
  {
    title: 'Merge Intervals',
    slug: 'merge-intervals',
    difficulty: 'Medium',
    topic: 'Greedy',
    functionName: 'merge',
    description:
      'Given an array of `intervals` where `intervals[i] = [start_i, end_i]`, merge all overlapping intervals, and return an array of the non-overlapping intervals that cover all the intervals in the input.',
    constraints: ['1 <= intervals.length <= 10^4', 'intervals[i].length == 2'],
    examples: [
      {
        input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]',
        output: '[[1,6],[8,10],[15,18]]',
        explanation: 'Intervals [1,3] and [2,6] overlap and merge into [1,6].',
      },
    ],
    visibleTestCases: [
      { input: '[[[1,3],[2,6],[8,10],[15,18]]]', expectedOutput: '[[1,6],[8,10],[15,18]]', displayInput: 'intervals = [[1,3],[2,6],[8,10],[15,18]]' },
      { input: '[[[1,4],[4,5]]]', expectedOutput: '[[1,5]]', displayInput: 'intervals = [[1,4],[4,5]]' },
    ],
    hiddenTestCases: [
      { input: '[[[1,4],[0,4]]]', expectedOutput: '[[0,4]]' },
      { input: '[[[1,4],[2,3]]]', expectedOutput: '[[1,4]]' },
    ],
    starterCode: {
      javascript: 'function merge(intervals) {\n  // Write your solution here\n  \n}',
      python: 'def merge(intervals):\n    # Write your solution here\n    pass',
      cpp: 'vector<vector<int>> merge(vector<vector<int>>& intervals) {\n    // Write your solution here\n}',
      java: 'public int[][] merge(int[][] intervals) {\n    // Write your solution here\n}',
    },
    tags: ['Greedy', 'Sorting', 'Intervals'],
  },
  // 30. Recursion - Easy
  {
    title: 'Power of Two',
    slug: 'power-of-two',
    difficulty: 'Easy',
    topic: 'Recursion',
    functionName: 'isPowerOfTwo',
    description:
      'Given an integer `n`, return `true` if it is a power of two. Otherwise, return `false`.\n\nAn integer `n` is a power of two if there exists an integer `x` such that `n == 2^x`.',
    constraints: ['-2^31 <= n <= 2^31 - 1'],
    examples: [
      {
        input: 'n = 16',
        output: 'true',
        explanation: '2^4 = 16.',
      },
    ],
    visibleTestCases: [
      { input: '[1]', expectedOutput: 'true', displayInput: 'n = 1' },
      { input: '[16]', expectedOutput: 'true', displayInput: 'n = 16' },
      { input: '[3]', expectedOutput: 'false', displayInput: 'n = 3' },
    ],
    hiddenTestCases: [
      { input: '[0]', expectedOutput: 'false' },
      { input: '[-16]', expectedOutput: 'false' },
    ],
    starterCode: {
      javascript: 'function isPowerOfTwo(n) {\n  // Write your solution here\n  \n}',
      python: 'def isPowerOfTwo(n):\n    # Write your solution here\n    pass',
      cpp: 'bool isPowerOfTwo(int n) {\n    // Write your solution here\n}',
      java: 'public boolean isPowerOfTwo(int n) {\n    // Write your solution here\n}',
    },
    tags: ['Recursion', 'Math', 'Bit Manipulation'],
  },
  // 31. Backtracking - Medium
  {
    title: 'Subsets',
    slug: 'subsets',
    difficulty: 'Medium',
    topic: 'Backtracking',
    functionName: 'subsets',
    description:
      'Given an integer array `nums` of unique elements, return all possible subsets (the power set) in standard backtracking order (include/exclude or lexicographic DFS order).',
    constraints: ['1 <= nums.length <= 10', '-10 <= nums[i] <= 10'],
    examples: [
      {
        input: 'nums = [1, 2, 3]',
        output: '[[],[1],[1,2],[1,2,3],[1,3],[2],[2,3],[3]]',
        explanation: 'All 2^3 = 8 subsets generated via DFS backtracking.',
      },
    ],
    visibleTestCases: [
      { input: '[[1,2,3]]', expectedOutput: '[[],[1],[1,2],[1,2,3],[1,3],[2],[2,3],[3]]', displayInput: 'nums = [1,2,3]' },
      { input: '[[0]]', expectedOutput: '[[],[0]]', displayInput: 'nums = [0]' },
    ],
    hiddenTestCases: [
      { input: '[[1,2]]', expectedOutput: '[[],[1],[1,2],[2]]' },
    ],
    starterCode: {
      javascript: 'function subsets(nums) {\n  // Write your solution here\n  \n}',
      python: 'def subsets(nums):\n    # Write your solution here\n    pass',
      cpp: 'vector<vector<int>> subsets(vector<int>& nums) {\n    // Write your solution here\n}',
      java: 'public List<List<Integer>> subsets(int[] nums) {\n    // Write your solution here\n}',
    },
    tags: ['Backtracking', 'Array', 'Recursion'],
  },
  // 32. Backtracking - Hard
  {
    title: 'N-Queens Count',
    slug: 'n-queens-count',
    difficulty: 'Hard',
    topic: 'Backtracking',
    functionName: 'totalNQueens',
    description:
      'The n-queens puzzle is the problem of placing `n` queens on an `n x n` chessboard such that no two queens attack each other.\n\nGiven an integer `n`, return the number of distinct solutions to the n-queens puzzle.',
    constraints: ['1 <= n <= 9'],
    examples: [
      {
        input: 'n = 4',
        output: '2',
        explanation: 'There are two distinct solutions to the 4-queens puzzle.',
      },
    ],
    visibleTestCases: [
      { input: '[4]', expectedOutput: '2', displayInput: 'n = 4' },
      { input: '[1]', expectedOutput: '1', displayInput: 'n = 1' },
    ],
    hiddenTestCases: [
      { input: '[5]', expectedOutput: '10' },
      { input: '[8]', expectedOutput: '92' },
    ],
    starterCode: {
      javascript: 'function totalNQueens(n) {\n  // Write your solution here\n  \n}',
      python: 'def totalNQueens(n):\n    # Write your solution here\n    pass',
      cpp: 'int totalNQueens(int n) {\n    // Write your solution here\n}',
      java: 'public int totalNQueens(int n) {\n    // Write your solution here\n}',
    },
    tags: ['Backtracking', 'Recursion'],
  },
];

module.exports = problemsPart2;
