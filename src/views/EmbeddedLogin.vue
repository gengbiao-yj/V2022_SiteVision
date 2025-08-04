<script setup lang="ts">
import CryptoJS from 'crypto-js';
import { authLogin } from '@/apis/user';
import md5 from 'js-md5';
import { storage } from '@/utils';
import { ElMessage } from 'element-plus';
import { basicStore } from '@/pinia';

const route = useRoute();
const router = useRouter();
const { setUserInfo } = basicStore;
const auth = route.query.auth;
const key = CryptoJS.enc.Utf8.parse('123456789asdfghj'); // 十六位十六进制数作为密钥
const iv = CryptoJS.enc.Utf8.parse('asdfghj123456789'); // 十六位十六进制数作为密钥偏移量

if (auth) {
  const encryptedHexStr = CryptoJS.enc.Hex.parse(auth);
  const srcs = CryptoJS.enc.Base64.stringify(encryptedHexStr);
  const decrypt = CryptoJS.AES.decrypt(srcs, key, {
    iv: iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7
  });
  const decryptedStr = decrypt.toString(CryptoJS.enc.Utf8);
  const value = decryptedStr.toString();
  const valArr = value.split(',');
  const phone = valArr[0];
  const cusNo = valArr[1];
  const displayMode = valArr[2];
  const projectId = valArr[3];
  const platuserid = valArr[4];
  const positionId = valArr[5]; // .split('-');
  const positionName = valArr[6];
  const timetamp = new Date().getTime();
  const code = `${timetamp}${md5(timetamp + 'sitesvision' + phone)}${phone}`;
  let _message;

  if (route.query.message) {
    const match = window.location.href.match(/message=([^&]*)/);
    const msg = match ? decodeURIComponent(match[1]) : null;
    const decryptedMsg = CryptoJS.AES.decrypt(msg, key, {
      iv: iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.ZeroPadding
    });
    const decryptedMessageText = decryptedMsg.toString(CryptoJS.enc.Utf8);
    _message = JSON.parse(decryptedMessageText);
  }
  authLogin({
    code,
    cusNo,
    projectId,
    platuserid
  }).then(res => {
    const { code, data, message } = res;
    if (code === 200) {
      data.swPositionId = positionId;
      data.swPositionName = positionName;
      setUserInfo(data);
      storage.setSession('isLogin', true);
      storage.setSession('embeddedDisplayMode', displayMode);
      const ti = setTimeout(() => {
        router.replace('/Main');
        if (_message) storage.setSession('pendingEvent', _message);
        clearTimeout(ti);
      }, 800);
    } else {
      ElMessage.error(message);
    }
  });
}
</script>
<script lang="ts">
export default {
  name: 'EmbeddedLogin'
};
</script>

<template>
  <div></div>
</template>

<style scoped lang="scss"></style>
