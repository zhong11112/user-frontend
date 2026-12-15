<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { listUsers, type UserSummary } from "./api";
import ExcelAnalysis from "./ExcelAnalysis.vue";

const users = ref<UserSummary[]>([]);
const state = ref<"loading" | "ready" | "error">("loading");
const nameSearch = ref("");
const nameQuery = computed(() => nameSearch.value.trim());
const retryCount = ref(0);

async function loadUsers(name: string, signal: AbortSignal) {
  try {
    const results = await listUsers(name, signal);
    if (signal.aborted) return;

    users.value = results;
    state.value = "ready";
  } catch {
    if (!signal.aborted) state.value = "error";
  }
}

watch([nameQuery, retryCount], ([name, attempt], [, previousAttempt], onCleanup) => {
  const request = new AbortController();
  state.value = "loading";

  const delay = attempt === previousAttempt ? 250 : 0;
  const timer = setTimeout(() => void loadUsers(name, request.signal), delay);
  onCleanup(() => {
    clearTimeout(timer);
    request.abort();
  });
}, { immediate: true });
</script>

<template>
  <main class="directory">
    <header class="directory-heading">
      <h1 id="directory-title">用户一览</h1>
      <p class="user-count" role="status">
        <template v-if="state === 'ready'">
          <template v-if="nameQuery">找到 {{ users.length }} 位用户</template>
          <template v-else>共 {{ users.length }} 位用户</template>
        </template>
      </p>
      <a class="analysis-link" href="#excel-analysis">Excel AI 分析</a>
    </header>

    <div class="directory-search">
      <label for="user-name-search">按姓名搜索</label>
      <input id="user-name-search" v-model="nameSearch" type="search" autocomplete="off" />
    </div>

    <div class="directory-panel" :aria-busy="state === 'loading'">
      <p v-if="state === 'loading'" class="feedback" role="status">正在加载用户…</p>
      <div v-else-if="state === 'error'" class="feedback error">
        <p role="alert">用户列表加载失败。</p>
        <button type="button" @click="retryCount++">重试</button>
      </div>
      <p v-else-if="!users.length" class="feedback">{{ nameQuery ? "未找到匹配的用户。" : "暂无用户。" }}</p>
      <table v-else aria-labelledby="directory-title">
        <thead>
          <tr>
            <th scope="col">姓名</th>
            <th scope="col">登录 ID</th>
            <th scope="col">角色</th>
            <th scope="col">状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <th scope="row">{{ user.displayName }}</th>
            <td class="login">{{ user.login }}</td>
            <td class="role">{{ user.isAdmin ? "管理员" : "普通用户" }}</td>
            <td>
              <span class="user-status" :class="{ active: user.isActive }">{{ user.isActive ? "已启用" : "已停用" }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <ExcelAnalysis />
  </main>
</template>
