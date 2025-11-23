<!-- src/App.vue -->
<template>
  <!-- 路由出口：所有页面都会渲染到这里 -->
  <router-view />
</template>

<style scoped>
/* 全局基础样式：清除默认边距、设置盒模型 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
</style>