import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
<<<<<<< HEAD
import quizReducer from './slices/quizSlice';
import resourcesReducer from './slices/resourceSlice';
=======
import messagingReducer from './slices/messagingSlice';
import searchReducer from './slices/searchSlice';
>>>>>>> f07ea42b33305bf639f48725825167c4307c66e2

const store = configureStore({
    reducer: {
        auth: authReducer,
<<<<<<< HEAD
        quiz: quizReducer,
        resources: resourcesReducer,
=======
        messaging: messagingReducer,   // M3
        search: searchReducer,         // M3
        // quiz: quizReducer,          // M2
        // resources: resourcesReducer, // M2
        // feed: feedReducer,          // M1
        // profile: profileReducer,    // M4
>>>>>>> f07ea42b33305bf639f48725825167c4307c66e2
    },
});

export default store;

