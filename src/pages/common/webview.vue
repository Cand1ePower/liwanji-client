<template>
    <view>
        <web-view :src="url"></web-view>
    </view>
</template>

<script>
export default {
    data() {
        return { url: '' }
    },
    onLoad(options) {
        // 接收传入的本地 HTML 路径
        if (options.url) {
            // 适配本地文件路径协议
            this.url = options.url;
        }
    }
}
</script>
