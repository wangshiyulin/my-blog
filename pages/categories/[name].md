---
title: 分类
aside: false
padding: false
---

<script setup>
import { useData } from "vitepress";
import Home from "@/views/Home.vue";
const { params } = useData();
</script>

<Home :showHeader="false" :showCategories="params.name" />
