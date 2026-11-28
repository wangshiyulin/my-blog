<!-- 分页 -->
<template>
  <nav v-if="totalPages > 1" class="pagination" aria-label="分页">
    <a
      v-if="currentPage > 1"
      class="page-item prev"
      :href="pageHref(currentPage - 1)"
      rel="prev"
    >
      <i class="iconfont icon-page-right" aria-hidden="true" />
      <span class="page-text">上页</span>
    </a>
    <div class="page-number">
      <template v-for="(item, index) in pageNumber" :key="index">
        <span v-if="item === '...'" class="point" aria-hidden="true">{{ item }}</span>
        <span v-else-if="item === currentPage" class="page-item choose" aria-current="page">
          {{ item }}
        </span>
        <a v-else class="page-item" :href="pageHref(item)" :aria-label="`第 ${item} 页`">
          {{ item }}
        </a>
      </template>
      <!-- 快速跳转 -->
      <form class="fast-jump" title="快速跳转" @submit.prevent="fastJump">
        <input
          v-model.number="jumpInput"
          aria-label="跳转页码"
          inputmode="numeric"
          pattern="[0-9]*"
          @input="validateInput"
        />
        <button type="submit" aria-label="跳转" :disabled="!jumpInput">
          <i class="iconfont icon-arrow-right" aria-hidden="true" />
        </button>
      </form>
    </div>
    <a
      v-if="currentPage < totalPages"
      class="page-item next"
      :href="pageHref(currentPage + 1)"
      rel="next"
    >
      <span class="page-text">下页</span>
      <i class="iconfont icon-page-right" aria-hidden="true" />
    </a>
  </nav>
</template>

<script setup>
import { useRouter } from "vitepress";

const router = useRouter();

// 分页数据
const props = defineProps({
  // 总数
  total: {
    type: Number,
    default: 0,
  },
  // 当前页数
  page: {
    type: Number,
    default: 1,
  },
  // 每页显示数量
  limit: {
    type: Number,
    default: 8,
  },
  // 跳转目录
  routePath: {
    type: String,
    default: "",
  },
  // 使用参数
  useParams: {
    type: Boolean,
    default: false,
  },
});

// 快速跳转数据
const jumpInput = ref(null);

// 页数数据
const currentPage = computed(() => props.page);

const totalPages = computed(() => Math.ceil(props.total / props.limit));

// 分页指示器数据
const pageNumber = computed(() => {
  let pages = [];
  const current = currentPage.value;
  const total = totalPages.value;
  const wingSize = 2; // 当前页前后要显示的页码数
  let startPage = Math.max(current - wingSize, 2);
  let endPage = Math.min(current + wingSize, total - 1);
  // 总是显示第一页
  pages.push(1);
  // 当 startPage > 2 时，前面需要显示省略号
  if (startPage > 2) {
    pages.push("...");
  } else {
    // 如果 startPage 是 2，不需要省略号，直接显示第二页
    startPage = 2;
  }
  // 显示中间范围的页码
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }
  // 当 endPage < totalPages-1 时，后面需要显示省略号
  if (endPage < total - 1) {
    pages.push("...");
  }
  // 总是显示最后一页，除非只有一页
  if (total > 1) pages.push(total);
  return pages;
});

// 检查输入
const validateInput = () => {
  const numericValue = Number(jumpInput.value);
  if (!Number.isInteger(numericValue) || numericValue < 1) {
    jumpInput.value = null;
  } else if (numericValue > totalPages.value) {
    jumpInput.value = totalPages.value;
  } else {
    jumpInput.value = numericValue;
  }
};

const pageHref = (page) => {
  if (page === 1) return props.routePath || "/";
  if (props.useParams) return `${props.routePath}?page=${page}`;
  return `${props.routePath}/page/${page}`;
};

// 快速跳转
const fastJump = () => {
  validateInput();
  const page = jumpInput.value;
  if (!page || page === currentPage.value) return;
  jumpInput.value = null;
  router.go(pageHref(page));
};
</script>

<style lang="scss" scoped>
.pagination {
  position: relative;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  margin-top: 20px;
  width: 100%;
  height: 40px;
  animation: fade-up 160ms ease-out backwards;
  .page-item {
    position: relative;
    display: flex;
    justify-content: center;
    align-items: center;
    width: 40px;
    height: 40px;
    border-radius: 8px;
    overflow: hidden;
    background-color: var(--main-card-background);
    border: 1px solid var(--main-card-border);
    box-shadow: 0 8px 16px -4px var(--main-border-shadow);
    transition:
      border-color 0.3s,
      box-shadow 0.3s;
    cursor: pointer;
    &.choose {
      cursor: default;
    }
    &:focus-visible {
      outline: 2px solid var(--main-color);
      outline-offset: 2px;
    }
    &.prev,
    &.next {
      position: absolute;
      width: 80px;
      left: 0;
      .iconfont {
        transform: rotate(180deg);
        transition:
          color 0.3s,
          transform 0.3s;
      }
      .page-text {
        opacity: 0;
        margin-left: 4px;
        margin-right: -36px;
        transition:
          opacity 0.3s,
          margin 0.3s;
      }
    }
    &.next {
      left: auto;
      right: 0;
      .iconfont {
        transform: rotate(0);
      }
      .page-text {
        margin-right: 4px;
        margin-left: -36px;
      }
    }
    &:is(:hover, :focus-visible) {
      border-color: var(--main-color);
      box-shadow: 0 8px 16px -4px var(--main-color-bg);
      .iconfont {
        color: var(--main-color);
      }
      &.prev,
      &.next {
        color: var(--main-color);
        .page-text {
          opacity: 1;
          margin-right: 0;
        }
      }
      &.next {
        .page-text {
          margin-right: 4px;
          margin-left: 0;
        }
      }
    }
  }
  .page-number {
    width: 100%;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    .page-item {
      margin: 0 6px;
      &.choose {
        color: var(--main-on-accent-color);
        border-color: var(--main-color);
        background-color: var(--main-color);
        box-shadow: 0 8px 16px -4px var(--main-color-bg);
      }
    }
    .point {
      margin: 0 4px;
      transform: translateY(-8px);
      font-size: 22px;
    }
    .fast-jump {
      position: relative;
      margin: 0 6px;
      input {
        border: none;
        outline: none;
        background: none;
        width: 40px;
        height: 40px;
        border-radius: 8px;
        padding: 0 8px;
        font-size: 16px;
        color: var(--main-font-color);
        background-color: var(--main-card-background);
        border: 1px solid var(--main-card-border);
        box-shadow: 0 8px 16px -4px var(--main-border-shadow);
        transition: all 0.3s;
      }
      button {
        position: absolute;
        display: flex;
        align-items: center;
        justify-content: center;
        top: 5px;
        right: 5px;
        width: 30px;
        height: 30px;
        padding: 0;
        border: 0;
        border-radius: 4px;
        color: var(--main-font-color);
        background-color: var(--main-card-background);
        transition:
          color 0.3s,
          opacity 0.3s,
          background-color 0.3s;
        cursor: pointer;
        &:disabled {
          pointer-events: none;
          cursor: default;
        }
        &:is(:hover, :focus-visible) {
          color: var(--main-on-accent-color);
          background-color: var(--main-color);
        }
      }
      &:focus-within,
      &:hover {
        input {
          width: 100px;
          border-color: var(--main-color);
          box-shadow: 0 8px 16px -4px var(--main-color-bg);
        }
        button:disabled {
          opacity: 0.2;
        }
      }
    }
  }
  @media (max-width: 768px) {
    .page-number {
      display: none;
    }
    .page-item {
      &:first-child {
        margin-right: 10px;
      }
      &:last-child {
        margin-left: 10px;
      }
    }
  }
}
</style>
