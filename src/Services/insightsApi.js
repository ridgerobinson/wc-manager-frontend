import axios from 'axios';
import axiosInstance from './Actions/axiosInterceptor';
import { BASE_API } from '../Config';

// Calls for the Insights, Data health and recap pages. They return the payload or throw,
// so pages can show their own loading and error states.
const post = async (path, body = {}) => {
    const { data } = await axiosInstance.post(`${BASE_API}${path}`, body);
    if (data.Response !== 1) throw new Error(data.Error || 'Something went wrong. Try again.');
    return data;
};

export const getSeasonList = async () => (await post('seasons/seasons', { GetAll: 1, SearchName: '' })).Seasons || [];
export const getAssistNetwork = async filters => (await post('insights/assistNetwork', filters)).AssistNetwork;
export const getPlayerImpact = async filters => (await post('insights/playerImpact', filters)).PlayerImpact;
export const getSeasonTrend = async filters => (await post('insights/seasonTrend', filters)).SeasonTrend;
export const getMilestones = async () => (await post('insights/milestones')).Milestones;
export const getDataHealth = async () => (await post('insights/dataHealth')).DataHealth;
export const setMatchesNoVideo = async ({ MatchIds, NoVideo }) => (await post('matches/setNoVideo', { MatchIds, NoVideo })).Updated;
export const getRecapLink = async ({ SeasonId, TeamLevel }) => (await post('insights/recapLink', { SeasonId, TeamLevel })).Token;

// Public: no token, and no redirect to the login page on failure
export const getPublicRecap = async token => {
    const { data } = await axios.get(`${BASE_API}public/recap/${encodeURIComponent(token)}`);
    if (data.Response !== 1) throw new Error(data.Error || 'This recap link is no longer valid');
    return data.Recap;
};
