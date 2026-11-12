// find()	Fetch documents
// create()	Create documents
// findByIdAndUpdate()	Update documents
// findByIdAndDelete()	Delete documents
// populate()	Fetch referenced document details
const mongoose = require("mongoose");
mongoose.connect("")
//schemas: -
const credentialSchema = mongoose.Schema({
    username: String,
    password: String
})

const organizationSchema = mongoose.Schema({
    name: String,
    description: String,
    organizationID: mongoose.Types.ObjectId, //IDs are stored in arrays of object format
    members: [mongoose.Types.ObjectId]
})

//models: -
const credentialModel = mongoose.model('Credential', credentialSchema);
const organizationModel = mongoose.model('Orgnaization', organizationSchemaSchema);

module.exports = {credentialModel, organizationModel}
