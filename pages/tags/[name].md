---
title: 标签
aside: false
padding: false
---

<script setup>
import { useData } from "vitepress";
import Home from "@/views/Home.vue";
const { params } = useData();
</script>

<Home :showHeader="false" :showTags="params.name" />
