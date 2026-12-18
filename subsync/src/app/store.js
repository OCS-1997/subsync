import { configureStore } from '@reduxjs/toolkit';

import authReducer from '@/features/Auth/authSlice';
import customerReducer from '@/features/Customers/customerSlice';
import itemGroupReducer from '@/features/Services/itemGroupSlice';
import serviceReducer from '@/features/Services/serviceSlice';
import vendorReducer from '@/features/Services/vendorSlice';
import domainReducer from '@/features/Domains/domainSlice';
import dcrReducer from '@/features/DCR/dcrSlice';
import contactsReducer from '@/features/Contacts/contactsSlice';
import opportunityReducer from '@/features/Opportunities/opportunitySlice';
import directoryReducer from '@/features/PhoneDirectory/directorySlice';
import appraisalReducer from '@/features/Appraisals/appraisalSlice';
import leavesReducer from '@/features/Leaves/leavesSlice';
import taskReducer from '@/features/Tasks/taskSlice';
import cvrReducer from '@/features/CVR/cvrSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    customers: customerReducer,
    services: serviceReducer,
    domains: domainReducer,
    vendors: vendorReducer,
    itemGroups: itemGroupReducer,
    dcr: dcrReducer,
    contacts: contactsReducer,
    opportunities: opportunityReducer,
    directory: directoryReducer,
    appraisals: appraisalReducer,
    leaves: leavesReducer,
    tasks: taskReducer,
    cvr: cvrReducer,
  },
});

