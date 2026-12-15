<template>
  <div class="max-w-settings mx-auto">
    <AppCard :level="1" class="mt-4 gap-4 flex flex-col md:flex-row md:justify-between md:items-center">
      <div class="flex flex-col items-start">
        <h1 class="text-page-title font-page-title text-text-strong">Project settings</h1>
        <p class="text-body font-body text-text-muted mt-1">
          Update the name and description of this project
        </p>
      </div>
      <div class="flex flex-row gap-2">
        <AppButton icon="lucide:undo" :to="`/projects/${route.params.id}`">Return</AppButton>
      </div>
    </AppCard>

    <ProjectNav :project-id="route.params.id" />

    <AppCard v-if="isLoading" :level="1" class="mt-4 flex flex-col items-center">
      <p class="text-caption font-caption">Loading Data...</p>
    </AppCard>

    <AppCard v-else :level="1" class="mt-4 flex flex-col gap-4">
      <AppInput label="Name" v-model="form.name" required :error="nameError" />
      <AppTextarea label="Description" v-model="form.description" :rows="4" />
      <div class="flex flex-row justify-end gap-2">
        <AppButton variant="ghost" @click="resetForm" :disabled="saveLoading || !isDirty">Reset</AppButton>
        <AppButton @click="saveProject" :loading="saveLoading" :disabled="!canSave">Save changes</AppButton>
      </div>
    </AppCard>
  </div>
</template>
<script setup>
import { useErrorWrapper } from '~/composables/useErrorWrapper';
import { useApi } from '~/composables/useApi';
import useNotification from '~/composables/useNotification'
const { showSuccess } = useNotification();
const route = useRoute();

const isLoading = ref(false);
const saveLoading = ref(false);

const project = ref({});
const form = ref({ name: '', description: '' });

const nameError = computed(() =>
  String(form.value.name ?? '').trim().length === 0 ? 'Name is required' : undefined
);

const isDirty = computed(() =>
  String(form.value.name ?? '') !== String(project.value.name ?? '') ||
  String(form.value.description ?? '') !== String(project.value.description ?? '')
);

const canSave = computed(() => !nameError.value && isDirty.value);

const applyProject = (data) => {
  project.value = data ?? {};
  form.value = {
    name: project.value.name ?? '',
    description: project.value.description ?? '',
  };
};

const resetForm = () => applyProject(project.value);

onMounted(() => {
  fetchData();
});

const fetchData = useErrorWrapper(async () => {
  const projectId = route.params.id;
  applyProject((await useApi("GET", `/projects/${projectId}`)).data);
}, isLoading)

const saveProject = useErrorWrapper(async () => {
  if (!canSave.value) return;

  const payload = {
    name: form.value.name,
    description: form.value.description,
  };

  const response = await useApi("PUT", `/projects/${route.params.id}`, null, payload);
  applyProject(response?.data ?? { ...project.value, ...payload });
  showSuccess("Project updated!");
}, saveLoading)
</script>
