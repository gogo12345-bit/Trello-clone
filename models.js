// find()	Fetch documents
// create()	Create documents
// findByIdAndUpdate()	Update documents
// findByIdAndDelete()	Delete documents
// populate()	Fetch referenced document details
const mongoose = require("mongoose");
mongoose.connect("")
//schemas: -
const credentialSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    }
});

const organizationSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    description: String,
    admin: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Credential",
        required: true
    },
    membersList: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Credential"
    }]
});

const technologySchema = new mongoose.Schema({
    organization_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Organization",
        required: true
    },
    technology: {
        type: String,
        required: true
    }
});

const statusSchema = new mongoose.Schema({
    organization_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Organization",
        required: true
    },
    technology_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Technology"
    },
    product: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ["pending", "in-progress", "delivered"],
        default: "pending"
    }
});

const credentialModel = mongoose.model("Credential", credentialSchema);
const organizationModel = mongoose.model("Organization", organizationSchema);
const technologyModel = mongoose.model("Technology", technologySchema);
const statusModel = mongoose.model("Status", statusSchema);

module.exports = {
    credentialModel,
    organizationModel,
    technologyModel,
    statusModel
};
