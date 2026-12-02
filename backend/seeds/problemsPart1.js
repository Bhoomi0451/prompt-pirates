const problemsPart1 = [
  // 1. Arrays - Easy
  {
    title: 'Two Sum',
    slug: 'two-sum',
    difficulty: 'Easy',
    topic: 'Arrays',
    functionName: 'twoSum',
    description:
      'Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.\n\nReturn the answer with the smaller index first.',
    constraints: [
      '2 <= nums.length <= 10^4',
      '-10^9 <= nums[i] <= 10^9',
      '-10^9 <= target <= 10^9',
      'Only one valid answer exists.',
    ],
    examples: [
      {
        input: 'nums = [2, 7, 11, 15], target = 9',
        output: '[0, 1]',
        explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].',
      },
      {
        input: 'nums = [3, 2, 4], target = 6',
        output: '[1, 2]',
        explanation: 'nums[1] + nums[2] == 6.',
      },
    ],
    visibleTestCases: [
      { input: '[[2,7,11,15],9]', expectedOutput: '[0,1]', displayInput: 'nums = [2,7,11,15], target = 9' },
      { input: '[[3,2,4],6]', expectedOutput: '[1,2]', displayInput: 'nums = [3,2,4], target = 6' },
      { input: '[[3,3],6]', expectedOutput: '[0,1]', displayInput: 'nums = [3,3], target = 6' },
    ],
    hiddenTestCases: [
      { input: '[[-1,-2,-3,-4,-5],-8]', expectedOutput: '[2,4]' },
      { input: '[[0,4,3,0],0]', expectedOutput: '[0,3]' },
    ],
    starterCode: {
      javascript: 'function twoSum(nums, target) {\n  // Write your solution here\n  \n}',
      python: 'def twoSum(nums, target):\n    # Write your solution here\n    pass',
      cpp: 'vector<int> twoSum(vector<int>& nums, int target) {\n    // Write your solution here\n}',
      java: 'public int[] twoSum(int[] nums, int target) {\n    // Write your solution here\n}',
    },
    tags: ['Array', 'Hash Table'],
  },
  // 2. Arrays - Easy
  {
    title: 'Best Time to Buy and Sell Stock',
    slug: 'best-time-to-buy-and-sell-stock',
    difficulty: 'Easy',
    topic: 'Arrays',
    functionName: 'maxProfit',
    description:
      'You are given an array `prices` where `prices[i]` is the price of a given stock on the `i`th day.\n\nYou want to maximize your profit by choosing a single day to buy one stock and choosing a different day in the future to sell that stock.\n\nReturn the maximum profit you can achieve from this transaction. If you cannot achieve any profit, return `0`.',
    constraints: ['1 <= prices.length <= 10^5', '0 <= prices[i] <= 10^4'],
    examples: [
      {
        input: 'prices = [7, 1, 5, 3, 6, 4]',
        output: '5',
        explanation: 'Buy on day 2 (price = 1) and sell on day 5 (price = 6), profit = 6 - 1 = 5.',
      },
      {
        input: 'prices = [7, 6, 4, 3, 1]',
        output: '0',
        explanation: 'No profitable transaction is possible.',
      },
    ],
    visibleTestCases: [
      { input: '[[7,1,5,3,6,4]]', expectedOutput: '5', displayInput: 'prices = [7,1,5,3,6,4]' },
      { input: '[[7,6,4,3,1]]', expectedOutput: '0', displayInput: 'prices = [7,6,4,3,1]' },
    ],
    hiddenTestCases: [
      { input: '[[1,2]]', expectedOutput: '1' },
      { input: '[[2,4,1,7]]', expectedOutput: '6' },
    ],
    starterCode: {
      javascript: 'function maxProfit(prices) {\n  // Write your solution here\n  \n}',
      python: 'def maxProfit(prices):\n    # Write your solution here\n    pass',
      cpp: 'int maxProfit(vector<int>& prices) {\n    // Write your solution here\n}',
      java: 'public int maxProfit(int[] prices) {\n    // Write your solution here\n}',
    },
    tags: ['Array', 'Dynamic Programming'],
  },
  // 3. Arrays - Medium
  {
    title: 'Maximum Subarray',
    slug: 'maximum-subarray',
    difficulty: 'Medium',
    topic: 'Arrays',
    functionName: 'maxSubArray',
    description:
      'Given an integer array `nums`, find the contiguous subarray (containing at least one number) which has the largest sum and return its sum.',
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    examples: [
      {
        input: 'nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]',
        output: '6',
        explanation: 'The subarray [4, -1, 2, 1] has the largest sum 6.',
      },
    ],
    visibleTestCases: [
      { input: '[[-2,1,-3,4,-1,2,1,-5,4]]', expectedOutput: '6', displayInput: 'nums = [-2,1,-3,4,-1,2,1,-5,4]' },
      { input: '[[1]]', expectedOutput: '1', displayInput: 'nums = [1]' },
      { input: '[[5,4,-1,7,8]]', expectedOutput: '23', displayInput: 'nums = [5,4,-1,7,8]' },
    ],
    hiddenTestCases: [
      { input: '[[-3,-2,-5,-1]]', expectedOutput: '-1' },
      { input: '[[1,2,3,-2,5]]', expectedOutput: '9' },
    ],
    starterCode: {
      javascript: 'function maxSubArray(nums) {\n  // Write your solution here\n  \n}',
      python: 'def maxSubArray(nums):\n    # Write your solution here\n    pass',
      cpp: 'int maxSubArray(vector<int>& nums) {\n    // Write your solution here\n}',
      java: 'public int maxSubArray(int[] nums) {\n    // Write your solution here\n}',
    },
    tags: ['Array', 'Kadane', 'Dynamic Programming'],
  },
  // 4. Arrays - Medium
  {
    title: 'Product of Array Except Self',
    slug: 'product-of-array-except-self',
    difficulty: 'Medium',
    topic: 'Arrays',
    functionName: 'productExceptSelf',
    description:
      'Given an integer array `nums`, return an array `answer` such that `answer[i]` is equal to the product of all the elements of `nums` except `nums[i]`.\n\nYou must write an algorithm that runs in O(n) time and without using the division operation.',
    constraints: ['2 <= nums.length <= 10^5', '-30 <= nums[i] <= 30'],
    examples: [
      {
        input: 'nums = [1, 2, 3, 4]',
        output: '[24, 12, 8, 6]',
        explanation: 'Each position contains the product of all other elements.',
      },
    ],
    visibleTestCases: [
      { input: '[[1,2,3,4]]', expectedOutput: '[24,12,8,6]', displayInput: 'nums = [1,2,3,4]' },
      { input: '[[-1,1,0,-3,3]]', expectedOutput: '[0,0,9,0,0]', displayInput: 'nums = [-1,1,0,-3,3]' },
    ],
    hiddenTestCases: [
      { input: '[[2,3]]', expectedOutput: '[3,2]' },
      { input: '[[0,0,5]]', expectedOutput: '[0,0,0]' },
    ],
    starterCode: {
      javascript: 'function productExceptSelf(nums) {\n  // Write your solution here\n  \n}',
      python: 'def productExceptSelf(nums):\n    # Write your solution here\n    pass',
      cpp: 'vector<int> productExceptSelf(vector<int>& nums) {\n    // Write your solution here\n}',
      java: 'public int[] productExceptSelf(int[] nums) {\n    // Write your solution here\n}',
    },
    tags: ['Array', 'Prefix Sum'],
  },
  // 5. Arrays - Hard
  {
    title: 'Trapping Rain Water',
    slug: 'trapping-rain-water',
    difficulty: 'Hard',
    topic: 'Arrays',
    functionName: 'trap',
    description:
      'Given `n` non-negative integers representing an elevation map where the width of each bar is `1`, compute how much water it can trap after raining.',
    constraints: ['1 <= height.length <= 2 * 10^4', '0 <= height[i] <= 10^5'],
    examples: [
      {
        input: 'height = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]',
        output: '6',
        explanation: '6 units of rain water are trapped between the bars.',
      },
    ],
    visibleTestCases: [
      { input: '[[0,1,0,2,1,0,1,3,2,1,2,1]]', expectedOutput: '6', displayInput: 'height = [0,1,0,2,1,0,1,3,2,1,2,1]' },
      { input: '[[4,2,0,3,2,5]]', expectedOutput: '9', displayInput: 'height = [4,2,0,3,2,5]' },
    ],
    hiddenTestCases: [
      { input: '[[1,2,3,4]]', expectedOutput: '0' },
      { input: '[[5,0,5]]', expectedOutput: '5' },
    ],
    starterCode: {
      javascript: 'function trap(height) {\n  // Write your solution here\n  \n}',
      python: 'def trap(height):\n    # Write your solution here\n    pass',
      cpp: 'int trap(vector<int>& height) {\n    // Write your solution here\n}',
      java: 'public int trap(int[] height) {\n    // Write your solution here\n}',
    },
    tags: ['Array', 'Two Pointers', 'Stack'],
  },
  // 6. Strings - Easy
  {
    title: 'Valid Palindrome',
    slug: 'valid-palindrome',
    difficulty: 'Easy',
    topic: 'Strings',
    functionName: 'isPalindrome',
    description:
      'A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward.\n\nGiven a string `s`, return `true` if it is a palindrome, or `false` otherwise.',
    constraints: ['1 <= s.length <= 2 * 10^5', 's consists only of printable ASCII characters.'],
    examples: [
      {
        input: 's = "A man, a plan, a canal: Panama"',
        output: 'true',
        explanation: '"amanaplanacanalpanama" is a palindrome.',
      },
    ],
    visibleTestCases: [
      { input: '["A man, a plan, a canal: Panama"]', expectedOutput: 'true', displayInput: 's = "A man, a plan, a canal: Panama"' },
      { input: '["race a car"]', expectedOutput: 'false', displayInput: 's = "race a car"' },
    ],
    hiddenTestCases: [
      { input: '[" "]', expectedOutput: 'true' },
      { input: '["0P"]', expectedOutput: 'false' },
    ],
    starterCode: {
      javascript: 'function isPalindrome(s) {\n  // Write your solution here\n  \n}',
      python: 'def isPalindrome(s):\n    # Write your solution here\n    pass',
      cpp: 'bool isPalindrome(string s) {\n    // Write your solution here\n}',
      java: 'public boolean isPalindrome(String s) {\n    // Write your solution here\n}',
    },
    tags: ['String', 'Two Pointers'],
  },
  // 7. Strings - Medium
  {
    title: 'Longest Substring Without Repeating Characters',
    slug: 'longest-substring-without-repeating-characters',
    difficulty: 'Medium',
    topic: 'Strings',
    functionName: 'lengthOfLongestSubstring',
    description:
      'Given a string `s`, find the length of the longest substring without repeating characters.',
    constraints: ['0 <= s.length <= 5 * 10^4', 's consists of English letters, digits, symbols and spaces.'],
    examples: [
      {
        input: 's = "abcabcbb"',
        output: '3',
        explanation: 'The answer is "abc", with length 3.',
      },
    ],
    visibleTestCases: [
      { input: '["abcabcbb"]', expectedOutput: '3', displayInput: 's = "abcabcbb"' },
      { input: '["bbbbb"]', expectedOutput: '1', displayInput: 's = "bbbbb"' },
      { input: '["pwwkew"]', expectedOutput: '3', displayInput: 's = "pwwkew"' },
    ],
    hiddenTestCases: [
      { input: '[""]', expectedOutput: '0' },
      { input: '["dvdf"]', expectedOutput: '3' },
    ],
    starterCode: {
      javascript: 'function lengthOfLongestSubstring(s) {\n  // Write your solution here\n  \n}',
      python: 'def lengthOfLongestSubstring(s):\n    # Write your solution here\n    pass',
      cpp: 'int lengthOfLongestSubstring(string s) {\n    // Write your solution here\n}',
      java: 'public int lengthOfLongestSubstring(String s) {\n    // Write your solution here\n}',
    },
    tags: ['String', 'Sliding Window', 'Hash Table'],
  },
  // 8. Strings - Medium
  {
    title: 'Longest Palindromic Substring',
    slug: 'longest-palindromic-substring',
    difficulty: 'Medium',
    topic: 'Strings',
    functionName: 'longestPalindrome',
    description:
      'Given a string `s`, return the longest palindromic substring in `s`. If multiple answers of the same maximum length exist, return the first one.',
    constraints: ['1 <= s.length <= 1000', 's consist of only digits and English letters.'],
    examples: [
      {
        input: 's = "babad"',
        output: '"bab"',
        explanation: '"aba" is also a valid answer; return the first longest palindrome.',
      },
    ],
    visibleTestCases: [
      { input: '["babad"]', expectedOutput: '"bab"', displayInput: 's = "babad"' },
      { input: '["cbbd"]', expectedOutput: '"bb"', displayInput: 's = "cbbd"' },
    ],
    hiddenTestCases: [
      { input: '["a"]', expectedOutput: '"a"' },
      { input: '["racecar"]', expectedOutput: '"racecar"' },
    ],
    starterCode: {
      javascript: 'function longestPalindrome(s) {\n  // Write your solution here\n  \n}',
      python: 'def longestPalindrome(s):\n    # Write your solution here\n    pass',
      cpp: 'string longestPalindrome(string s) {\n    // Write your solution here\n}',
      java: 'public String longestPalindrome(String s) {\n    // Write your solution here\n}',
    },
    tags: ['String', 'Dynamic Programming'],
  },
  // 9. Hashing - Easy
  {
    title: 'Valid Anagram',
    slug: 'valid-anagram',
    difficulty: 'Easy',
    topic: 'Hashing',
    functionName: 'isAnagram',
    description:
      'Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise.',
    constraints: ['1 <= s.length, t.length <= 5 * 10^4', 's and t consist of lowercase English letters.'],
    examples: [
      {
        input: 's = "anagram", t = "nagaram"',
        output: 'true',
        explanation: 'Both strings contain the exact same character frequencies.',
      },
    ],
    visibleTestCases: [
      { input: '["anagram","nagaram"]', expectedOutput: 'true', displayInput: 's = "anagram", t = "nagaram"' },
      { input: '["rat","car"]', expectedOutput: 'false', displayInput: 's = "rat", t = "car"' },
    ],
    hiddenTestCases: [
      { input: '["a","ab"]', expectedOutput: 'false' },
      { input: '["listen","silent"]', expectedOutput: 'true' },
    ],
    starterCode: {
      javascript: 'function isAnagram(s, t) {\n  // Write your solution here\n  \n}',
      python: 'def isAnagram(s, t):\n    # Write your solution here\n    pass',
      cpp: 'bool isAnagram(string s, string t) {\n    // Write your solution here\n}',
      java: 'public boolean isAnagram(String s, String t) {\n    // Write your solution here\n}',
    },
    tags: ['Hash Table', 'String', 'Sorting'],
  },
  // 10. Hashing - Medium
  {
    title: 'Group Anagrams',
    slug: 'group-anagrams',
    difficulty: 'Medium',
    topic: 'Hashing',
    functionName: 'groupAnagrams',
    description:
      'Given an array of strings `strs`, group the anagrams together. Sort each group lexicographically and sort the outer list by the first element of each group.',
    constraints: ['1 <= strs.length <= 10^4', '0 <= strs[i].length <= 100'],
    examples: [
      {
        input: 'strs = ["eat", "tea", "tan", "ate", "nat", "bat"]',
        output: '[["ate","eat","tea"],["bat"],["nat","tan"]]',
        explanation: 'Grouped by sorted character signature.',
      },
    ],
    visibleTestCases: [
      {
        input: '[["eat","tea","tan","ate","nat","bat"]]',
        expectedOutput: '[["ate","eat","tea"],["bat"],["nat","tan"]]',
        displayInput: 'strs = ["eat","tea","tan","ate","nat","bat"]',
      },
      { input: '[[""]]', expectedOutput: '[[""]]', displayInput: 'strs = [""]' },
    ],
    hiddenTestCases: [
      { input: '[["a"]]', expectedOutput: '[["a"]]' },
      { input: '[["cab","pug","pei","nay","ron","rae","ems","ida","mes"]]', expectedOutput: '[["cab"],["ems","mes"],["ida"],["nay"],["pei"],["pug"],["rae"],["ron"]]' },
    ],
    starterCode: {
      javascript: 'function groupAnagrams(strs) {\n  // Write your solution here\n  \n}',
      python: 'def groupAnagrams(strs):\n    # Write your solution here\n    pass',
      cpp: 'vector<vector<string>> groupAnagrams(vector<string>& strs) {\n    // Write your solution here\n}',
      java: 'public List<List<String>> groupAnagrams(String[] strs) {\n    // Write your solution here\n}',
    },
    tags: ['Array', 'Hash Table', 'String'],
  },
  // 11. Hashing - Medium
  {
    title: 'Subarray Sum Equals K',
    slug: 'subarray-sum-equals-k',
    difficulty: 'Medium',
    topic: 'Hashing',
    functionName: 'subarraySum',
    description:
      'Given an array of integers `nums` and an integer `k`, return the total number of subarrays whose sum equals to `k`.',
    constraints: ['1 <= nums.length <= 2 * 10^4', '-1000 <= nums[i] <= 1000', '-10^7 <= k <= 10^7'],
    examples: [
      {
        input: 'nums = [1, 1, 1], k = 2',
        output: '2',
        explanation: 'Subarrays [1,1] at indices (0,1) and (1,2) sum to 2.',
      },
    ],
    visibleTestCases: [
      { input: '[[1,1,1],2]', expectedOutput: '2', displayInput: 'nums = [1,1,1], k = 2' },
      { input: '[[1,2,3],3]', expectedOutput: '2', displayInput: 'nums = [1,2,3], k = 3' },
    ],
    hiddenTestCases: [
      { input: '[[1,-1,0],0]', expectedOutput: '3' },
      { input: '[[3,4,7,2,-3,1,4,2],7]', expectedOutput: '4' },
    ],
    starterCode: {
      javascript: 'function subarraySum(nums, k) {\n  // Write your solution here\n  \n}',
      python: 'def subarraySum(nums, k):\n    # Write your solution here\n    pass',
      cpp: 'int subarraySum(vector<int>& nums, int k) {\n    // Write your solution here\n}',
      java: 'public int subarraySum(int[] nums, int k) {\n    // Write your solution here\n}',
    },
    tags: ['Array', 'Hash Table', 'Prefix Sum'],
  },
  // 12. Binary Search - Easy
  {
    title: 'Binary Search',
    slug: 'binary-search',
    difficulty: 'Easy',
    topic: 'Binary Search',
    functionName: 'search',
    description:
      'Given an array of integers `nums` which is sorted in ascending order, and an integer `target`, write a function to search `target` in `nums`. If `target` exists, return its index. Otherwise, return `-1`.\n\nYou must write an algorithm with O(log n) runtime complexity.',
    constraints: ['1 <= nums.length <= 10^4', 'All integers in nums are unique and sorted in ascending order.'],
    examples: [
      {
        input: 'nums = [-1, 0, 3, 5, 9, 12], target = 9',
        output: '4',
        explanation: '9 exists in nums and its index is 4.',
      },
    ],
    visibleTestCases: [
      { input: '[[-1,0,3,5,9,12],9]', expectedOutput: '4', displayInput: 'nums = [-1,0,3,5,9,12], target = 9' },
      { input: '[[-1,0,3,5,9,12],2]', expectedOutput: '-1', displayInput: 'nums = [-1,0,3,5,9,12], target = 2' },
    ],
    hiddenTestCases: [
      { input: '[[5],5]', expectedOutput: '0' },
      { input: '[[1,3,5,7,9],1]', expectedOutput: '0' },
    ],
    starterCode: {
      javascript: 'function search(nums, target) {\n  // Write your solution here\n  \n}',
      python: 'def search(nums, target):\n    # Write your solution here\n    pass',
      cpp: 'int search(vector<int>& nums, int target) {\n    // Write your solution here\n}',
      java: 'public int search(int[] nums, int target) {\n    // Write your solution here\n}',
    },
    tags: ['Binary Search', 'Array'],
  },
  // 13. Binary Search - Medium
  {
    title: 'Search in Rotated Sorted Array',
    slug: 'search-in-rotated-sorted-array',
    difficulty: 'Medium',
    topic: 'Binary Search',
    functionName: 'searchRotated',
    description:
      'There is an integer array `nums` sorted in ascending order (with distinct values) that is possibly rotated at an unknown pivot index.\n\nGiven the array `nums` after the possible rotation and an integer `target`, return the index of `target` if it is in `nums`, or `-1` if it is not in `nums`.\n\nYou must write an algorithm with O(log n) runtime complexity.',
    constraints: ['1 <= nums.length <= 5000', 'All values of nums are unique.'],
    examples: [
      {
        input: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 0',
        output: '4',
        explanation: '0 is located at index 4.',
      },
    ],
    visibleTestCases: [
      { input: '[[4,5,6,7,0,1,2],0]', expectedOutput: '4', displayInput: 'nums = [4,5,6,7,0,1,2], target = 0' },
      { input: '[[4,5,6,7,0,1,2],3]', expectedOutput: '-1', displayInput: 'nums = [4,5,6,7,0,1,2], target = 3' },
    ],
    hiddenTestCases: [
      { input: '[[1],0]', expectedOutput: '-1' },
      { input: '[[3,1],1]', expectedOutput: '1' },
    ],
    starterCode: {
      javascript: 'function searchRotated(nums, target) {\n  // Write your solution here\n  \n}',
      python: 'def searchRotated(nums, target):\n    # Write your solution here\n    pass',
      cpp: 'int searchRotated(vector<int>& nums, int target) {\n    // Write your solution here\n}',
      java: 'public int searchRotated(int[] nums, int target) {\n    // Write your solution here\n}',
    },
    tags: ['Binary Search', 'Array'],
  },
  // 14. Stack - Easy
  {
    title: 'Valid Parentheses',
    slug: 'valid-parentheses',
    difficulty: 'Easy',
    topic: 'Stack',
    functionName: 'isValid',
    description:
      'Given a string `s` containing just the characters `(`, `)`, `{`, `}`, `[` and `]`, determine if the input string is valid.\n\nAn input string is valid if:\n1. Open brackets must be closed by the same type of brackets.\n2. Open brackets must be closed in the correct order.',
    constraints: ['1 <= s.length <= 10^4', 's consists of parentheses only: ()[]{}'],
    examples: [
      {
        input: 's = "()[]{}"',
        output: 'true',
        explanation: 'Every opening bracket is matched in order.',
      },
    ],
    visibleTestCases: [
      { input: '["()"]', expectedOutput: 'true', displayInput: 's = "()"' },
      { input: '["()[]{}"]', expectedOutput: 'true', displayInput: 's = "()[]{}"' },
      { input: '["(]"]', expectedOutput: 'false', displayInput: 's = "(]"' },
    ],
    hiddenTestCases: [
      { input: '["([)]"]', expectedOutput: 'false' },
      { input: '["{[]}"]', expectedOutput: 'true' },
    ],
    starterCode: {
      javascript: 'function isValid(s) {\n  // Write your solution here\n  \n}',
      python: 'def isValid(s):\n    # Write your solution here\n    pass',
      cpp: 'bool isValid(string s) {\n    // Write your solution here\n}',
      java: 'public boolean isValid(String s) {\n    // Write your solution here\n}',
    },
    tags: ['Stack', 'String'],
  },
  // 15. Stack - Medium
  {
    title: 'Daily Temperatures',
    slug: 'daily-temperatures',
    difficulty: 'Medium',
    topic: 'Stack',
    functionName: 'dailyTemperatures',
    description:
      'Given an array of integers `temperatures` represents the daily temperatures, return an array `answer` such that `answer[i]` is the number of days you have to wait after the `i`th day to get a warmer temperature. If there is no future day for which this is possible, keep `answer[i] == 0`.',
    constraints: ['1 <= temperatures.length <= 10^5', '30 <= temperatures[i] <= 100'],
    examples: [
      {
        input: 'temperatures = [73, 74, 75, 71, 69, 72, 76, 73]',
        output: '[1, 1, 4, 2, 1, 1, 0, 0]',
        explanation: 'Monotonic stack finds the next warmer day.',
      },
    ],
    visibleTestCases: [
      { input: '[[73,74,75,71,69,72,76,73]]', expectedOutput: '[1,1,4,2,1,1,0,0]', displayInput: 'temperatures = [73,74,75,71,69,72,76,73]' },
      { input: '[[30,40,50,60]]', expectedOutput: '[1,1,1,0]', displayInput: 'temperatures = [30,40,50,60]' },
    ],
    hiddenTestCases: [
      { input: '[[30,60,90]]', expectedOutput: '[1,1,0]' },
      { input: '[[90,80,70]]', expectedOutput: '[0,0,0]' },
    ],
    starterCode: {
      javascript: 'function dailyTemperatures(temperatures) {\n  // Write your solution here\n  \n}',
      python: 'def dailyTemperatures(temperatures):\n    # Write your solution here\n    pass',
      cpp: 'vector<int> dailyTemperatures(vector<int>& temperatures) {\n    // Write your solution here\n}',
      java: 'public int[] dailyTemperatures(int[] temperatures) {\n    // Write your solution here\n}',
    },
    tags: ['Stack', 'Monotonic Stack', 'Array'],
  },
  // 16. Queue - Medium
  {
    title: 'Sliding Window Maximum',
    slug: 'sliding-window-maximum',
    difficulty: 'Hard',
    topic: 'Queue',
    functionName: 'maxSlidingWindow',
    description:
      'You are given an array of integers `nums`, there is a sliding window of size `k` which is moving from the very left of the array to the very right. Return the max sliding window.',
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4', '1 <= k <= nums.length'],
    examples: [
      {
        input: 'nums = [1, 3, -1, -3, 5, 3, 6, 7], k = 3',
        output: '[3, 3, 5, 5, 6, 7]',
        explanation: 'Each window of size 3 yields its maximum element.',
      },
    ],
    visibleTestCases: [
      { input: '[[1,3,-1,-3,5,3,6,7],3]', expectedOutput: '[3,3,5,5,6,7]', displayInput: 'nums = [1,3,-1,-3,5,3,6,7], k = 3' },
      { input: '[[1],1]', expectedOutput: '[1]', displayInput: 'nums = [1], k = 1' },
    ],
    hiddenTestCases: [
      { input: '[[9,11],2]', expectedOutput: '[11]' },
      { input: '[[4,-2],2]', expectedOutput: '[4]' },
    ],
    starterCode: {
      javascript: 'function maxSlidingWindow(nums, k) {\n  // Write your solution here\n  \n}',
      python: 'def maxSlidingWindow(nums, k):\n    # Write your solution here\n    pass',
      cpp: 'vector<int> maxSlidingWindow(vector<int>& nums, int k) {\n    // Write your solution here\n}',
      java: 'public int[] maxSlidingWindow(int[] nums, int k) {\n    // Write your solution here\n}',
    },
    tags: ['Queue', 'Sliding Window', 'Monotonic Deque'],
  },
];

module.exports = problemsPart1;
