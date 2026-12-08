import { describe, it, expect } from 'vitest';
import {
  CASUAL_LEAVE_SUBTYPES,
  ORDINARY_LEAVE_SUBTYPES,
  getLeaveCategoryFromType,
  getLeaveSubjectText,
  getLeaveTypePhraseForRecommendation,
  getLeaveTypeShortLabel,
  isOrdinaryLeaveType,
  isPostFactoLeaveType,
  isStationLeaveType,
  mapLeaveTypeToCategory,
} from '../leave';

describe('leave constants and helpers', () => {
  it('defines 3 casual subtypes and 3 ordinary subtypes', () => {
    expect(CASUAL_LEAVE_SUBTYPES).toHaveLength(3);
    expect(ORDINARY_LEAVE_SUBTYPES).toHaveLength(3);
  });

  it('identifies ordinary, post-facto, and station leave types', () => {
    expect(isOrdinaryLeaveType('ORDINARY')).toBe(true);
    expect(isOrdinaryLeaveType('ORDINARY_POST_FACTO')).toBe(true);
    expect(isOrdinaryLeaveType('ORDINARY_STATION_LEAVE')).toBe(true);
    expect(isOrdinaryLeaveType('CASUAL')).toBe(false);

    expect(isPostFactoLeaveType('POST_FACTO')).toBe(true);
    expect(isPostFactoLeaveType('ORDINARY_POST_FACTO')).toBe(true);
    expect(isPostFactoLeaveType('ORDINARY')).toBe(false);

    expect(isStationLeaveType('STATION_LEAVE')).toBe(true);
    expect(isStationLeaveType('ORDINARY_STATION_LEAVE')).toBe(true);
    expect(isStationLeaveType('CASUAL')).toBe(false);
  });

  it('derives category and maps subtypes between CL and OL', () => {
    expect(getLeaveCategoryFromType('CASUAL')).toBe('CL');
    expect(getLeaveCategoryFromType('ORDINARY_STATION_LEAVE')).toBe('OL');
    expect(mapLeaveTypeToCategory('CASUAL', 'OL')).toBe('ORDINARY');
    expect(mapLeaveTypeToCategory('POST_FACTO', 'OL')).toBe('ORDINARY_POST_FACTO');
    expect(mapLeaveTypeToCategory('STATION_LEAVE', 'OL')).toBe('ORDINARY_STATION_LEAVE');
    expect(mapLeaveTypeToCategory('ORDINARY_POST_FACTO', 'CL')).toBe('POST_FACTO');
  });

  it('formats subject text using সাধারণ for ordinary leaves and নৈমিত্তিক for casual leaves', () => {
    expect(getLeaveSubjectText('CASUAL', '০১ (এক)', true, 'CL')).toBe(
      'বিষয়ঃ ০১ (এক) দিনের নৈমিত্তিক ছুটি মঞ্জুরির আবেদন।'
    );
    expect(getLeaveSubjectText('ORDINARY', '০১ (এক)', true, 'OL')).toBe(
      'বিষয়ঃ ০১ (এক) দিনের সাধারণ ছুটি মঞ্জুরির আবেদন।'
    );
    expect(getLeaveSubjectText('ORDINARY_POST_FACTO', 'দুই (০২)', true, 'OL')).toBe(
      'বিষয়ঃ দুই (০২) দিনের ঘটনাত্তোর সাধারণ ছুটির জন্য আবেদন।'
    );
    expect(getLeaveSubjectText('ORDINARY_STATION_LEAVE', 'তিন (০৩)', true, 'OL')).toBe(
      'বিষয়ঃ তিন (০৩) দিনের কর্মস্থল ত্যাগের অনুমতিসহ সাধারণ ছুটির জন্য আবেদন।'
    );
  });

  it('returns proper short labels and recommendation phrases', () => {
    expect(getLeaveTypeShortLabel('ORDINARY')).toBe('সাধারণ ছুটি');
    expect(getLeaveTypeShortLabel('ORDINARY_POST_FACTO')).toBe('ঘটনাত্তোর সাধারণ ছুটি');
    expect(getLeaveTypeShortLabel('ORDINARY_STATION_LEAVE')).toBe('কর্মস্থল ত্যাগের অনুমতিসহ সাধারণ ছুটি');
    expect(getLeaveTypePhraseForRecommendation('ORDINARY_POST_FACTO')).toBe('ঘটনাত্তোর সাধারণ');
    expect(getLeaveTypePhraseForRecommendation('', 'OL')).toBe('সাধারণ');
  });
});
