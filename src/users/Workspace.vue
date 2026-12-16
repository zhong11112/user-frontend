<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef, watchEffect } from "vue";
import UserDirectory from "./UserDirectory.vue";
import ExcelAnalysis from "./ExcelAnalysis.vue";
import BrowserAutomation from "./BrowserAutomation.vue";

const pages = [
  {
    hash: "#users",
    title: "用户管理",
    component: UserDirectory,
    icon: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 3.5a4 4 0 0 1 0 7.5 M22 21v-2a4 4 0 0 0-3-3.87",
  },
  {
    hash: "#excel-analysis",
    title: "文件上传",
    component: ExcelAnalysis,
    icon: "M12 16V3 M7 8l5-5 5 5 M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4",
  },
  {
    hash: "#browser-automation",
    title: "浏览器自动化",
    component: BrowserAutomation,
    icon: "M20 12V5a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7 M2 8h18 M6 5.5h.1 M9 5.5h.1 M14 12l8 4-3.5 1.5L17 21z",
  },
];

function resolvePage() {
  return pages.find(page => page.hash === window.location.hash) ?? pages[0];
}

const activePage = shallowRef(resolvePage());

function changePage() {
  activePage.value = resolvePage();
  window.scrollTo(0, 0);
}

watchEffect(() => { document.title = activePage.value.title; });
onMounted(() => window.addEventListener("hashchange", changePage));
onBeforeUnmount(() => window.removeEventListener("hashchange", changePage));
</script>

<template>
  <div class="workspace">
    <aside class="sidebar">
      <div class="brand">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="2" y="2" width="9" height="9" rx="2" />
          <rect x="13" y="2" width="9" height="9" rx="2" fill="#7eb8ff" />
          <rect x="2" y="13" width="9" height="9" rx="2" />
          <rect x="13" y="13" width="9" height="9" rx="2" />
        </svg>
        <span>管理工作台</span>
      </div>
      <nav aria-label="主导航">
        <a v-for="page in pages" :key="page.hash" :href="page.hash"
          :aria-current="activePage === page ? 'page' : undefined">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="page.icon" />
          </svg>
          {{ page.title }}
        </a>
      </nav>
    </aside>

    <main class="content">
      <h1>{{ activePage.title }}</h1>
      <KeepAlive>
        <component :is="activePage.component" />
      </KeepAlive>
    </main>
  </div>
</template>
