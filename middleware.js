const jwt = require("jsonwebtoken");
function authMiddleware(req, res, next){
    //here, we will decode the token
    const token = req.headers.token;
    try{
        const response = jwt.verify(token, "secret12436t2849");
        req.id = response.id //id of the user currently signed in
        req.username = response.username
    }
    catch{
        return res.json({
            msg: "token used has malware"
        })
    }
    next();
}
module.exports = {
    authMiddleware: authMiddleware
}
