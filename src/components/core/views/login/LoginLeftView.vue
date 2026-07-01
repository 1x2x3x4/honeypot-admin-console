<!-- 登录、注册、忘记密码页面左侧视觉区域 -->
<template>
  <aside class="login-left-view">
    <img
      class="map-background"
      :src="backgroundSrc || loginBackground"
      alt=""
      aria-hidden="true"
    />
    <div class="grid-layer"></div>
    <div class="background-overlay"></div>
    <div class="scan-beam"></div>
    <div class="network-glow"></div>

    <div v-if="!hideContent" class="text-wrap">
      <h1>{{ $t('login.leftView.title') }}</h1>
      <p>{{ $t('login.leftView.subTitle') }}</p>
    </div>
  </aside>
</template>

<script setup lang="ts">
  import loginBackground from '@imgs/login/tpot-auth-background.webp'

  defineProps<{
    hideContent?: boolean
    backgroundSrc?: string
  }>()
</script>

<style lang="scss" scoped>
  .login-left-view {
    position: relative;
    box-sizing: border-box;
    width: 62vw;
    height: 100%;
    min-width: 560px;
    padding: 28px 32px;
    overflow: hidden;
    color: #fff;
    background: #06122e;
    isolation: isolate;

    .map-background {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }

    .map-background {
      z-index: -4;
      object-fit: cover;
      object-position: center;
      filter: saturate(1.08) brightness(0.86);
      animation: mapReveal 1s ease-out both;
    }

    .grid-layer {
      position: absolute;
      inset: 0;
      z-index: -2;
      pointer-events: none;
      background:
        linear-gradient(rgb(125 211 252 / 10%) 1px, transparent 1px),
        linear-gradient(90deg, rgb(125 211 252 / 10%) 1px, transparent 1px);
      background-size: 42px 42px;
      mask-image: linear-gradient(90deg, transparent 0%, #000 16%, #000 86%, transparent 100%);
      animation: gridDrift 14s linear infinite;
    }

    .background-overlay {
      position: absolute;
      inset: 0;
      z-index: -1;
      background:
        linear-gradient(180deg, rgb(3 10 31 / 38%) 0%, transparent 38%),
        linear-gradient(0deg, rgb(3 10 31 / 86%) 0%, rgb(3 10 31 / 8%) 44%),
        linear-gradient(90deg, rgb(4 13 38 / 42%) 0%, transparent 58%);
    }

    .scan-beam {
      position: absolute;
      top: -18%;
      left: -34%;
      z-index: 0;
      width: 42%;
      height: 140%;
      pointer-events: none;
      background: linear-gradient(90deg, transparent, rgb(103 232 249 / 18%), transparent);
      filter: blur(1px);
      transform: rotate(13deg);
      animation: scanSweep 5.8s ease-in-out infinite;
    }

    .network-glow {
      position: absolute;
      top: -24%;
      right: -12%;
      z-index: -1;
      width: 520px;
      height: 520px;
      pointer-events: none;
      background: radial-gradient(circle, rgb(59 130 246 / 22%), transparent 66%);
      animation: glowPulse 5s ease-in-out infinite;
    }

    .text-wrap {
      position: absolute;
      right: 44px;
      bottom: 54px;
      left: 44px;
      z-index: 2;
      max-width: 720px;
      animation: contentEnter 0.8s 0.15s ease-out both;

      h1 {
        font-size: clamp(26px, 2.3vw, 40px);
        font-weight: 600;
        line-height: 1.25;
        color: #fff;
        text-shadow: 0 4px 24px rgb(0 0 0 / 40%);
      }

      p {
        max-width: 640px;
        margin-top: 13px;
        font-size: 15px;
        line-height: 1.75;
        color: rgb(218 235 255 / 76%);
      }
    }
  }

  @keyframes mapReveal {
    from {
      opacity: 0;
    }

    to {
      opacity: 1;
    }
  }

  @keyframes gridDrift {
    from {
      background-position: 0 0;
    }

    to {
      background-position: 84px 42px;
    }
  }

  @keyframes scanSweep {
    0% {
      opacity: 0;
      transform: translateX(0) rotate(13deg);
    }

    18%,
    68% {
      opacity: 1;
    }

    100% {
      opacity: 0;
      transform: translateX(360%) rotate(13deg);
    }
  }

  @keyframes contentEnter {
    from {
      opacity: 0;
      transform: translateY(18px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes glowPulse {
    0%,
    100% {
      opacity: 0.55;
      transform: scale(0.96);
    }

    50% {
      opacity: 1;
      transform: scale(1.06);
    }
  }

  @media only screen and (width <= 1500px) {
    .login-left-view {
      width: 58vw;
      min-width: 500px;
    }
  }

  @media only screen and (width <= 1180px) {
    .login-left-view {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .login-left-view * {
      animation: none !important;
    }
  }
</style>
