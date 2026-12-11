<script setup lang="ts">
import { onMounted, ref } from "vue";
import { listUsers, type UserSummary } from "./api";

const users = ref<UserSummary[]>([]);
const state = ref<"loading" | "ready" | "error">("loading");

async function loadUsers() {
  state.value = "loading";
  try {
    users.value = await listUsers();
    state.value = "ready";
  } catch {
    state.value = "error";
  }
}

onMounted(loadUsers);
</script>

<template>
  <main class="directory">
    <header class="directory-heading">
      <h1 id="directory-title">用户一览</h1>
      <p class="user-count" role="status">
        <template v-if="state === 'ready'">共 {{ users.length }} 位用户</template>
      </p>
    </header>

    <div class="directory-panel" :aria-busy="state === 'loading'">
      <p v-if="state === 'loading'" class="feedback" role="status">正在加载用户…</p>
      <div v-else-if="state === 'error'" class="feedback error">
        <p role="alert">用户列表加载失败。</p>
        <button type="button" @click="loadUsers">重试</button>
      </div>
      <p v-else-if="!users.length" class="feedback">暂无用户。</p>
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
  </main>
</template>
