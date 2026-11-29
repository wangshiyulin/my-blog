<!-- 作者社交入口，独立于页脚和其他侧栏组件。 -->
<template>
  <nav v-if="validLinks.length" class="author-social" aria-label="作者社交链接">
    <a
      v-for="item in validLinks"
      :key="item.icon"
      :href="item.link"
      :aria-label="item.label"
      :title="item.label"
      :target="item.link.startsWith('mailto:') ? undefined : '_blank'"
      :rel="item.link.startsWith('mailto:') ? undefined : 'noopener noreferrer'"
      class="social-link"
    >
      <i :class="`iconfont icon-${item.icon}`" aria-hidden="true" />
    </a>
  </nav>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  links: { type: Array, default: () => [] },
});
// 配置意外缺字段时仅忽略该入口，不牵连整张作者卡片。
const validLinks = computed(() => props.links.filter(item =>
  item && typeof item.icon === "string" && typeof item.label === "string" &&
  typeof item.link === "string" && /^(https:\/\/|mailto:)/.test(item.link),
));
</script>

<style lang="scss" scoped>
.author-social {
  display: flex;
  flex: 0 0 auto;
  gap: 6px;
  align-items: center;
  justify-content: center;
  .social-link {
    width: 32px;
    height: 32px;
    display: inline-grid;
    place-items: center;
    border-radius: 50%;
    background-color: var(--main-color-opacity);
    transition: background-color 160ms, transform 160ms var(--main-motion-ease);
    .iconfont {
      display: grid;
      place-items: center;
      font-size: 18px;
      line-height: 1;
      color: var(--main-font-color);
    }
    // 按字号补偿图标字体的字形左偏。
    .icon-github { transform: translateX(0.14em); }
    .icon-email,
    .icon-twitter-x { transform: translateX(0.09em); }
    &:hover {
      background-color: var(--main-card-background);
      .iconfont { color: var(--main-font-color); }
    }
    &:focus-visible { outline: 2px solid var(--main-color); outline-offset: 2px; }
    @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
      &:hover { transform: translateY(-2px); }
      &:active { transform: none; }
    }
  }
}
</style>
