# My solutions (as submitted)

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [Problem index](04-leetcode/Leetcode/README.md) | [LeetCode home](04-leetcode/README.md)

These are the 13 problems already solved in this repo, copied from the `.java` files under `04-leetcode/Leetcode/` so the code can be read on the site. They are LeetCode submissions, so they use `class Solution` and need `import java.util.*;` where collections appear. Re-solve three of them from scratch each week, then compare.

### 0004-median-of-two-sorted-arrays
**Topics:** array, binary search, divide and conquer. [LeetCode 4](https://leetcode.com/problems/median-of-two-sorted-arrays/) · [problem statement](04-leetcode/Leetcode/0004-median-of-two-sorted-arrays/README.md)

```java
class Solution {
    public double findMedianSortedArrays(int[] input1, int[] input2) {
        if (input1.length > input2.length) {
            return findMedianSortedArrays(input2, input1);
        }
        int x = input1.length;
        int y = input2.length;

        int low = 0;
        int high = x;
        while (low <= high) {
            int partitionX = (low + high)/2;
            int partitionY = (x + y + 1)/2 - partitionX;
            int maxLeftX = (partitionX == 0) ? Integer.MIN_VALUE : input1[partitionX - 1];
            int minRightX = (partitionX == x) ? Integer.MAX_VALUE : input1[partitionX];

            int maxLeftY = (partitionY == 0) ? Integer.MIN_VALUE : input2[partitionY - 1];
            int minRightY = (partitionY == y) ? Integer.MAX_VALUE : input2[partitionY];

            if (maxLeftX <= minRightY && maxLeftY <= minRightX) {
                if ((x + y) % 2 == 0) {
                    return ((double)Math.max(maxLeftX, maxLeftY) + Math.min(minRightX, minRightY))/2;
                } else {
                    return (double)Math.max(maxLeftX, maxLeftY);
                }
            } else if (maxLeftX > minRightY) {
                high = partitionX - 1;
            } else { 
                low = partitionX + 1;
            }
        }
        return -1;
    }
}
```

### 0033-search-in-rotated-sorted-array
**Topics:** array, binary search. [LeetCode 33](https://leetcode.com/problems/search-in-rotated-sorted-array/) · [problem statement](04-leetcode/Leetcode/0033-search-in-rotated-sorted-array/README.md)

```java
class Solution {
    public int search(int[] nums, int target) {
        int left = 0 ;
        int right = nums.length;
        int  i = 0;
        //first find max to get pivot
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        for(; i < nums.length ; i++){
            // heap.add(nums[i]);
            // if(heap.size() > 1){
            //     heap.poll();
            // }
            if(nums[i] == target){
                return i;
            }
        }
        return -1;
    }
}
```

### 0167-two-sum-ii-input-array-is-sorted
**Topics:** array, two pointers, binary search. [LeetCode 167](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) · [problem statement](04-leetcode/Leetcode/0167-two-sum-ii-input-array-is-sorted/README.md)

```java
class Solution {
    public int[] twoSum(int[] numbers, int target) {
        HashMap<Integer,Integer> sb = new HashMap<>();
        for(int i = 0 ; i < numbers.length ; i++){
            int remaining = target - numbers[i];
            if(sb.containsKey(remaining)){
                return new int[]{sb.get(remaining)+1 , i+1};
            }else{
                sb.put(numbers[i] , i);
            }   
        }
        return new int[]{};
    }
}
```

### 0215-kth-largest-element-in-an-array
**Topics:** sorting, heap, quickselect, divide and conquer. [LeetCode 215](https://leetcode.com/problems/kth-largest-element-in-an-array/) · [problem statement](04-leetcode/Leetcode/0215-kth-largest-element-in-an-array/README.md)

```java
class Solution {
    public int findKthLargest(int[] nums, int k) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        for(int i : nums){
            heap.add(i);
            if(heap.size() > k){
                heap.poll();
            }
        } 
        return heap.peek();
    }
}
```

### 0217-contains-duplicate
**Topics:** hash table, sorting. [LeetCode 217](https://leetcode.com/problems/contains-duplicate/) · [problem statement](04-leetcode/Leetcode/0217-contains-duplicate/README.md)

```java
class Solution {
    public boolean containsDuplicate(int[] nums) {
        int size = nums.length-1;
        int count = 1;
        // HashMap<Integer,Integer> hm = new HashMap<>();
        //     for(int i = 0; i <= size ;i++){
        //         if( !hm.containsKey(nums[i])){
        //             hm.put(nums[i],i);
        //         }else{
        //             return true;
        //         }
        //     }
        // return false;
        HashSet<Integer> hs = new HashSet<>();
        for(int i = 0; i <= size ; i++ ){
            if(hs.contains(nums[i])){
                return true;
            }else{
                hs.add(nums[i]);
            }
        }
        return false;
    }
}
```

### 0268-missing-number
**Topics:** hash table, math, bit manipulation, binary search, sorting. [LeetCode 268](https://leetcode.com/problems/missing-number/) · [problem statement](04-leetcode/Leetcode/0268-missing-number/README.md)

```java
class Solution {
    public int missingNumber(int[] nums) {
        int sum = 0;
        int len = nums.length;
        for(int i = 0 ; i < len ; i++){
            sum += nums[i];
        }
        return (len*(len+1))/2 - sum;
    }
}
```

### 0448-find-all-numbers-disappeared-in-an-array
**Topics:** array, hash table. [LeetCode 448](https://leetcode.com/problems/find-all-numbers-disappeared-in-an-array/) · [problem statement](04-leetcode/Leetcode/0448-find-all-numbers-disappeared-in-an-array/README.md)

```java
class Solution {
    public List<Integer> findDisappearedNumbers(int[] nums) {
        Set<Integer> sb = new HashSet<>();
        for(int  i : nums){
            sb.add(i);
        }
        List<Integer> ar = new ArrayList<>();
        for(int j  = 1 ; j <= nums.length ; j++){
            if(!sb.contains(j)){
                ar.add(j);
            }
        }
        return ar;
    }
}
```

### 0745-find-smallest-letter-greater-than-target
**Topics:** array, binary search. [LeetCode 745](https://leetcode.com/problems/find-smallest-letter-greater-than-target/) · [problem statement](04-leetcode/Leetcode/0745-find-smallest-letter-greater-than-target/README.md)

```java
//LinkedIn Amazon Bloomberg
class Solution {
    public char nextGreatestLetter(char[] letters, char target) {
        char result = ' ';
        for(int i = letters.length-1 ; i >= 0 ; i--){
            if( letters[i] > target){
                result = letters[i];
            }
        }
        return result == ' ' ? letters[0] : result;
    }
}
```

### 0898-transpose-matrix
**Topics:** matrix, simulation. [LeetCode 898](https://leetcode.com/problems/transpose-matrix/) · [problem statement](04-leetcode/Leetcode/0898-transpose-matrix/README.md)

```java
class Solution {
    public int[][] transpose(int[][] matrix) {
        int col = matrix[0].length;
        int row = matrix.length;
        int[][] transpose  = new int[col][row];
        for(int  i = 0 ; i < row ;i++){
            for(int  j = 0 ; j < col ;j++){
                transpose[j][i] = matrix[i][j];
            }
        }
        return transpose;
    }
}
```

### 1542-consecutive-characters
**Topics:** string. [LeetCode 1542](https://leetcode.com/problems/consecutive-characters/) · [problem statement](04-leetcode/Leetcode/1542-consecutive-characters/README.md)

```java
class Solution {
    public int maxPower(String s) {
        int i = 1;
        int result = 0;
        int count = 1;
        for( ; i < s.length() ; i++){
            if(s.charAt(i) == s.charAt( i -1 )){
                ++count;
            }else{
                result = Math.max(result , count);
                count = 1;
            }
        }
        result = Math.max(result , count);
        return result;
    }
}
```

### 1580-shuffle-the-array
**Topics:** array. [LeetCode 1580](https://leetcode.com/problems/shuffle-the-array/) · [problem statement](04-leetcode/Leetcode/1580-shuffle-the-array/README.md)

```java
class Solution {
    public int[] shuffle(int[] nums, int n) {
        int  j = 0;
        int index = 0;
        int a[] = new int[nums.length];
        while(j!= n){
           a[index++] = nums[j];
           a[index++] = nums[j+n]; 
            j++;
        }
        return a;
    }
}
```

### 1646-kth-missing-positive-number
**Topics:** array, binary search. [LeetCode 1646](https://leetcode.com/problems/kth-missing-positive-number/) · [problem statement](04-leetcode/Leetcode/1646-kth-missing-positive-number/README.md)

```java
class Solution {
    public int findKthPositive(int[] arr, int k) {
        int len = arr.length;
        Set<Integer> sb = new HashSet<>();
        List<Integer> sc = new ArrayList<>();
        for(int  i = 0 ; i < len ;i++){
            sb.add(arr[i]);
        }
        for(int i = 1 ; i < arr[arr.length-1] ; i++){
            if( !sb.contains(i) ){
                sc.add(i);
            }
        }
        if(sc.isEmpty()){
            return arr[arr.length-1]+k;
        }else if(sc.size() >= k){
            return sc.get(k-1);
        }else if(sc.size() < k){
            return arr[arr.length-1] + k - sc.size();
        }
        return 0;
    }
}
```

### 2305-append-k-integers-with-minimal-sum
**Topics:** math, greedy, sorting. [LeetCode 2305](https://leetcode.com/problems/append-k-integers-with-minimal-sum/) · [problem statement](04-leetcode/Leetcode/2305-append-k-integers-with-minimal-sum/README.md)

```java
import java.util.HashSet;
import java.util.Arrays;

class Solution {
    public long minimalKSum(int[] nums, int k) {
        // Sort the array to process the numbers in order.
        Arrays.sort(nums);

        long sum = 0;
        int prev = 0; // This variable tracks the previous number.
        int idx = 0; // Pointer to nums.

        // Step 1: Add missing numbers from 1 to nums[0] - 1, if any
        while (k > 0 && prev < nums[0] - 1) {
            sum += prev + 1;
            prev++;
            k--;
        }

        // Step 2: Process the numbers from the sorted array
        while (idx < nums.length && k > 0) {
            int current = nums[idx];
            int start = prev + 1;  // Start checking from the next number after `prev`.

            // Add missing numbers between prev and current
            while (start < current && k > 0) {
                sum += start;
                start++;
                k--;
            }

            prev = current; // Update prev to current number.
            idx++;
        }

        // Step 3: If there are still missing numbers (after max element in nums), add them
        while (k > 0) {
            sum += prev + 1;  // Add next missing number
            prev++;  // Move to the next number.
            k--;  // Decrease k.
        }

        return sum;
    }
}
```

