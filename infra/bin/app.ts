import { App } from 'aws-cdk-lib';
import { OttersApiStack } from '../lib/otters-api-stack';
import { OttersRestApiStack } from '../lib/otters-rest-api-stack';

const app = new App();
// Both gateways deploy by default so the web app can compare them; -c apiType=http|rest picks one.
const apiType = app.node.tryGetContext('apiType');
if (apiType !== 'rest') new OttersApiStack(app, 'OttersApiStack');
if (apiType !== 'http') new OttersRestApiStack(app, 'OttersRestApi');
