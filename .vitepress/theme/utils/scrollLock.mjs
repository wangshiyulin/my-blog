import { onBeforeUnmount, onMounted, watch } from "vue";

let lockCount = 0;
let previousOverflow = "";

export const useBodyScrollLock = (isOpen) => {
  let locked = false;
  let stop;

  const update = (open) => {
    if (open === locked) return;
    locked = open;
    if (open) {
      if (lockCount++ === 0) {
        previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
      }
    } else if (--lockCount === 0) {
      document.body.style.overflow = previousOverflow;
    }
  };

  onMounted(() => {
    stop = watch(isOpen, update, { immediate: true });
  });
  onBeforeUnmount(() => {
    stop?.();
    update(false);
  });
};
