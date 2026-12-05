export interface ContactSubmission {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  service: string;
  message: string;
  source: string;
  createdAt: string;
  read: boolean;
  emailed: boolean;
}

export interface CmsSuccessStory {
  id: string;
  name: string;
  from: string;
  visa: string;
  imageSrc: string;
  description?: string;
  createdAt?: string;
}

export interface CmsData {
  submissions: ContactSubmission[];
  mediaOverrides: Record<string, string>;
  contentOverrides: Record<string, string>;
  customStories?: CmsSuccessStory[];
  hiddenDefaultStoryIds?: string[];
  updatedAt: string;
}
