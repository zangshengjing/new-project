import { useState, useRef, useCallback, useEffect, useMemo } from 'react';

/**
 * 虚拟列表 Hook — 支持动态高度 + 回调 ref
 *
 * @param {Object} options
 * @param {Array}  options.items          数据列表
 * @param {number} options.estimateHeight 预估单项高度 (px)
 * @param {number} options.overscan       额外渲染项数（默认 3）
 * @param {number} options.gap            项间距 (px, 默认 12)
 */
export function useVirtualList({ items = [], estimateHeight = 140, overscan = 3, gap = 12 }) {
  /* ---------- 容器 ---------- */
  // 存储真实 DOM 节点（供 scrollTo 等命令式操作使用）
  const containerElRef = useRef(null);
  // ResizeObserver 实例
  const observerRef = useRef(null);
  const [containerHeight, setContainerHeight] = useState(0);

  /* ---------- 滚动 ---------- */
  // ref 存储最新 scrollTop，避免 React 异步状态过期
  const scrollTopRef = useRef(0);
  // 版本号驱动 useMemo 重算
  const [scrollVersion, setScrollVersion] = useState(0);

  /* ---------- 高度测量 ---------- */
  const heightCache = useRef({});
  // 测量后触发重算的版本号
  const [measureVersion, setMeasureVersion] = useState(0);

  /* ================================================================
   * 回调 ref：React 会在元素挂载/卸载/变更时调用，完美支持条件渲染
   * ================================================================ */
  const containerRef = useCallback((el) => {
    //  --- 清理旧的 observer ---
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }

    containerElRef.current = el;

    if (el) {
      // 立即读取初始高度
      const h = el.clientHeight;
      if (h > 0) setContainerHeight(h);

      // 监听尺寸变化
      const observer = new ResizeObserver(([entry]) => {
        const newH = entry.contentRect.height;
        if (newH > 0) {
          // 用函数式 setState 避免闭包捕获过时值
          setContainerHeight((prev) => (prev === newH ? prev : newH));
        }
      });
      observer.observe(el);
      observerRef.current = observer;
    }
  }, []);

  // 卸载时清理 observer
  useEffect(() => {
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []);

  /* ---------- 滚动处理 ---------- */
  const handleScroll = useCallback((e) => {
    scrollTopRef.current = e.target.scrollTop;
    setScrollVersion((v) => v + 1);
  }, []);

  /* ---------- 高度查询 ---------- */
  const getHeight = useCallback(
    (index) => heightCache.current[index] ?? estimateHeight,
    [estimateHeight],
  );

  /* ---------- 测量回调 ---------- */
  const measureRef = useCallback(
    (index) => (el) => {
      if (!el) return;
      const height = el.getBoundingClientRect().height;
      if (height <= 0) return;

      const prev = heightCache.current[index];
      // 只在高度显著变化（> 1px）时更新，防止无限循环
      if (prev === undefined || Math.abs(prev - height) > 1) {
        heightCache.current[index] = height;
        setMeasureVersion((v) => v + 1);
      }
    },
    [],
  );

  /* ---------- 数据变更时重置 ---------- */
  useEffect(() => {
    heightCache.current = {};
    // 重置滚动位置（ref + DOM 双重重置）
    scrollTopRef.current = 0;
    const el = containerElRef.current;
    if (el) {
      // 直接操作 DOM，确保滚动条立即归零
      el.scrollTop = 0;
    }
    // 通知版本变更，触发重算
    setScrollVersion((v) => v + 1);
    setMeasureVersion((v) => v + 1);
  }, [items]);

  /* ================================================================
   * 核心计算：可见范围 & 偏移量
   * ================================================================ */
  const safeContainerHeight = containerHeight || 600;

  const { totalHeight, visibleRange, offsets } = useMemo(() => {
    const scrollTop = scrollTopRef.current;
    const n = items.length;

    // 构建偏移量数组（每一项的 top 值）
    const off = new Array(n);
    let total = 0;
    for (let i = 0; i < n; i++) {
      off[i] = total;
      total += getHeight(i) + gap;
    }
    if (total > 0) total -= gap; // 最后一项无间距

    // 二分定位可见范围起点/终点
    const start = binarySearch(off, scrollTop);
    const end = binarySearch(off, scrollTop + safeContainerHeight) + 1;

    return {
      totalHeight: Math.max(total, 0),
      offsets: off,
      visibleRange: {
        start: Math.max(0, start - overscan),
        end: Math.min(n, end + overscan),
      },
    };
  }, [items, scrollVersion, safeContainerHeight, getHeight, gap, overscan, measureVersion]);

  /* ---------- 可见项列表 ---------- */
  const visibleItems = useMemo(() => {
    const { start, end } = visibleRange;
    if (start >= end) return [];

    const result = new Array(end - start);
    for (let i = start; i < end; i++) {
      result[i - start] = {
        item: items[i],
        index: i,
        style: {
          position: 'absolute',
          top: offsets[i] ?? i * (estimateHeight + gap),
          left: 0,
          right: 0,
        },
      };
    }
    return result;
  }, [items, visibleRange, offsets, estimateHeight, gap]);

  /* ---------- 命令式滚动 ---------- */
  const scrollTo = useCallback((top) => {
    const el = containerElRef.current;
    if (el) {
      el.scrollTop = top;
      scrollTopRef.current = top;
      setScrollVersion((v) => v + 1);
    }
  }, []);

  return {
    containerRef, // 回调 ref，直接用于 JSX 的 ref={containerRef}
    containerStyle: {
      overflow: 'auto',
      position: 'relative',
      WebkitOverflowScrolling: 'touch',
    },
    wrapperStyle: {
      position: 'relative',
      height: totalHeight,
      width: '100%',
    },
    visibleItems,
    measureRef,
    handleScroll,
    scrollTop: scrollTopRef.current,
    scrollTo,
  };
}

/* ================================================================
 * 二分查找：返回 offsets 中最后一个 <= value 的索引
 * ================================================================ */
function binarySearch(offsets, value) {
  let low = 0;
  let high = offsets.length - 1;
  while (low <= high) {
    const mid = (low + high) >>> 1; // 无符号右移 = 快速整除
    if (offsets[mid] <= value) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return Math.max(0, low - 1);
}
