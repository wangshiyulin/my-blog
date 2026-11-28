---
title: 页面索引跳转
sitemap: false
head:
  - - meta
    - name: robots
      content: noindex,follow
---

<script setup>
import { onMounted } from "vue"
import { useRouter } from "vitepress"
    
const router = useRouter();

onMounted(() => router.go("/"));
</script>

[返回青鸾小栈首页](/)
