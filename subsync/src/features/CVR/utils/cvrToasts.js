import { dynaura } from '@/utils/toast';

export function confirmDeleteToast({ id, title, description, onConfirm }) {
  dynaura.warning({
    id,
    title,
    description,
    duration: null,
    button: {
      title: 'Delete',
      onClick: async () => {
        await onConfirm();
      },
    },
    secondaryButton: {
      title: 'Cancel',
      onClick: () => {},
    },
  });
}
